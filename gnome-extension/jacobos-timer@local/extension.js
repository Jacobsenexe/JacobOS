import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Soup from 'gi://Soup?version=3.0';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const API_URL = 'http://127.0.0.1:3000/api/timer/status';
const APP_URL = 'http://localhost:3000/timer';
const POLL_ACTIVE_SEC = 3;
const POLL_IDLE_SEC = 5;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

function formatDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    const pad = n => String(n).padStart(2, '0');
    if (hours > 0)
        return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    return `${pad(minutes)}:${pad(seconds)}`;
}

function truncateLabel(text, maxLen = 22) {
    if (!text)
        return 'Focus';
    return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

class JacobOSTimerIndicator extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    constructor() {
        super(0.5, 'JacobOS Focus Timer', false);

        this._destroyed = false;
        this._state = null;
        this._pollId = 0;
        this._tickId = 0;
        this._cancellable = new Gio.Cancellable();
        this._session = new Soup.Session({timeout: 2});

        this._box = new St.BoxLayout({
            style_class: 'jacobos-panel-box',
            y_align: Clutter.ActorAlign.CENTER,
        });

        this._dot = new St.Widget({
            style_class: 'jacobos-dot',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._dot.set_style('background-color: #6366f1;');

        this._themeLabel = new St.Label({
            style_class: 'jacobos-theme',
            text: '',
            y_align: Clutter.ActorAlign.CENTER,
        });

        this._timeLabel = new St.Label({
            style_class: 'jacobos-time',
            text: '00:00',
            y_align: Clutter.ActorAlign.CENTER,
        });

        this._box.add_child(this._dot);
        this._box.add_child(this._themeLabel);
        this._box.add_child(this._timeLabel);
        this.add_child(this._box);

        // Popup menu
        this._infoItem = new PopupMenu.PopupMenuItem('', {reactive: false});
        this.menu.addMenuItem(this._infoItem);
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        this._toggleItem = new PopupMenu.PopupMenuItem('Pausieren');
        this._toggleItem.connect('activate', () => this._sendAction('toggle-pause'));
        this.menu.addMenuItem(this._toggleItem);

        const openItem = new PopupMenu.PopupMenuItem('JacobOS öffnen');
        openItem.connect('activate', () => {
            try {
                Gio.AppInfo.launch_default_for_uri(APP_URL, null);
            } catch (e) {
                console.error('[JacobOS]', e);
            }
        });
        this.menu.addMenuItem(openItem);

        this.visible = false;

        // Start 1s local tick and immediate server poll
        this._tickId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            if (this._destroyed)
                return GLib.SOURCE_REMOVE;
            this._render();
            return GLib.SOURCE_CONTINUE;
        });

        this._fetchStatus();
    }

    _schedulePoll(delaySeconds) {
        if (this._destroyed)
            return;
        if (this._pollId) {
            GLib.Source.remove(this._pollId);
            this._pollId = 0;
        }
        this._pollId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, delaySeconds, () => {
            this._pollId = 0;
            if (!this._destroyed)
                this._fetchStatus();
            return GLib.SOURCE_REMOVE;
        });
    }

    _fetchStatus() {
        if (this._destroyed || !this._session)
            return;

        const msg = Soup.Message.new('GET', API_URL);
        this._session.send_and_read_async(
            msg,
            GLib.PRIORITY_DEFAULT,
            this._cancellable,
            (session, res) => {
                if (this._destroyed)
                    return;

                try {
                    const bytes = session.send_and_read_finish(res);
                    if (!bytes || msg.get_status() !== Soup.Status.OK) {
                        this._applyState(null);
                        this._schedulePoll(POLL_IDLE_SEC);
                        return;
                    }
                    const text = new TextDecoder().decode(bytes.get_data());
                    const data = JSON.parse(text);
                    this._applyState(data);
                    this._schedulePoll(data?.isRunning ? POLL_ACTIVE_SEC : POLL_IDLE_SEC);
                } catch {
                    if (!this._destroyed) {
                        this._applyState(null);
                        this._schedulePoll(POLL_IDLE_SEC);
                    }
                }
            }
        );
    }

    _sendAction(action) {
        if (this._destroyed || !this._session)
            return;

        const msg = Soup.Message.new('POST', API_URL);
        const body = new GLib.Bytes(new TextEncoder().encode(JSON.stringify({action})));
        msg.set_request_body_from_bytes('application/json', body);

        this._session.send_and_read_async(
            msg,
            GLib.PRIORITY_DEFAULT,
            this._cancellable,
            (session, res) => {
                if (this._destroyed)
                    return;
                try {
                    const bytes = session.send_and_read_finish(res);
                    if (bytes && msg.get_status() === Soup.Status.OK) {
                        const data = JSON.parse(new TextDecoder().decode(bytes.get_data()));
                        this._applyState(data);
                    }
                } catch {
                    // Ignore transient action errors
                }
            }
        );
    }

    _applyState(data) {
        if (!data || !data.isRunning) {
            this._state = null;
            this.visible = false;
            return;
        }

        // Compute offset between local wall-clock and server timestamp to avoid clock skew
        const base = typeof data.baseElapsedSec === 'number'
            ? data.baseElapsedSec
            : (data.elapsedSeconds || 0);
        const runningFromResumed = !data.isPaused && typeof data.resumedAt === 'number';

        this._state = {
            ...data,
            _baseSec: base,
            _resumedAtMs: runningFromResumed ? data.resumedAt : null,
        };
        this._render();
    }

    _render() {
        const s = this._state;
        if (!s || !s.isRunning) {
            this.visible = false;
            return;
        }

        let elapsed = s._baseSec;
        if (!s.isPaused && s._resumedAtMs)
            elapsed += Math.max(0, Math.floor((Date.now() - s._resumedAtMs) / 1000));

        const themeName = s.theme?.name || 'Focus';
        const color = HEX_COLOR_RE.test(s.theme?.color || '') ? s.theme.color : '#6366f1';

        this._dot.set_style(`background-color: ${color};`);
        this._themeLabel.text = truncateLabel(themeName);
        this._timeLabel.text = `${s.isPaused ? '⏸ ' : ''}${formatDuration(elapsed)}`;

        if (s.isPaused)
            this._box.add_style_class_name('jacobos-paused');
        else
            this._box.remove_style_class_name('jacobos-paused');

        const projSuffix = s.project?.name ? ` · ${s.project.name}` : '';
        const statusText = s.isPaused ? 'Pausiert' : 'Läuft';
        this._infoItem.label.text = `${themeName}${projSuffix} (${statusText})`;
        this._toggleItem.label.text = s.isPaused ? 'Fortsetzen' : 'Pausieren';

        this.visible = true;
    }

    destroy() {
        this._destroyed = true;
        if (this._pollId) {
            GLib.Source.remove(this._pollId);
            this._pollId = 0;
        }
        if (this._tickId) {
            GLib.Source.remove(this._tickId);
            this._tickId = 0;
        }
        if (this._cancellable) {
            this._cancellable.cancel();
            this._cancellable = null;
        }
        if (this._session) {
            this._session.abort();
            this._session = null;
        }
        super.destroy();
    }
}

export default class JacobOSTimerExtension extends Extension {
    enable() {
        this._indicator = new JacobOSTimerIndicator();
        Main.panel.addToStatusArea(this.uuid, this._indicator, 1, 'center');
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
