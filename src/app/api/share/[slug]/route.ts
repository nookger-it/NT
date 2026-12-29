import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const row = await prisma.deck.findUnique({ where: { shareSlug: slug } });
    if (!row || !row.isPublic) {
      return NextResponse.json(
        { error: "ไม่พบสไลด์หรือลิงก์นี้ถูกปิดการแชร์ไว้" },
        { status: 404 }
      );
    }
    return NextResponse.json({
      title: row.title,
      shareSlug: row.shareSlug,
      updatedAt: row.updatedAt,
      deck: row.deckJson,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load shared deck" },
      { status: 500 }
    );
  }
}
