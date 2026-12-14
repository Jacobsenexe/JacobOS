import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const { id } = params;
    const body = await req.json();
    const { notes, durationSec } = body;

    const session = await prisma.session.update({
      where: { id },
      data: {
        ...(notes !== undefined ? { notes: notes?.trim() || null } : {}),
        ...(durationSec !== undefined ? { durationSec: Math.max(1, Math.round(durationSec)) } : {}),
      },
      include: {
        theme: true,
        project: true,
      },
    });

    return NextResponse.json(session);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const { id } = params;
    await prisma.session.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
