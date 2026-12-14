export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function POST(req: Request) {
  const denied = await requireApiAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const { name, description, themeId } = body;

    if (!name || !themeId) {
      return NextResponse.json({ error: "Name and themeId are required" }, { status: 400 });
    }

    const project = await prisma.project.create({
      data: {
        name: name.trim(),
        description: description ? description.trim() : null,
        themeId,
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
