import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const { id } = params;
    const body = await req.json();
    const { name, description, color, icon } = body;

    const theme = await prisma.theme.update({
      where: { id },
      data: {
        ...(name ? { name: name.trim() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {}),
        ...(color ? { color } : {}),
        ...(icon ? { icon } : {}),
      },
    });

    return NextResponse.json(theme);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const { id } = params;
    await prisma.theme.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
