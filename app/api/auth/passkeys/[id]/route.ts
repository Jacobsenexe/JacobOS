export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (name.length < 1 || name.length > 60) {
    return NextResponse.json(
      { error: "Name muss zwischen 1 und 60 Zeichen lang sein" },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.passkey.update({
      where: { id: params.id },
      data: { name },
      select: {
        id: true,
        name: true,
        deviceType: true,
        backedUp: true,
        createdAt: true,
        lastUsedAt: true,
      },
    });
    return NextResponse.json({ passkey: updated });
  } catch {
    return NextResponse.json({ error: "Passkey nicht gefunden" }, { status: 404 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const count = await prisma.passkey.count();
  if (count <= 1) {
    return NextResponse.json(
      {
        error:
          "Der letzte Passkey kann nicht gelöscht werden. Füge zuerst einen zweiten Passkey hinzu.",
      },
      { status: 400 }
    );
  }

  try {
    await prisma.passkey.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Passkey nicht gefunden" }, { status: 404 });
  }
}
