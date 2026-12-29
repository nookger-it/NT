import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PresentationDeck } from "@/types/presentation";

function makeShareSlug(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < 8; i++) {
    s += chars[Math.floor(Math.random() * chars.length)];
  }
  return s;
}

export async function GET() {
  try {
    const decks = await prisma.deck.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        shareSlug: true,
        isPublic: true,
        title: true,
        subtitle: true,
        framework: true,
        themeId: true,
        fontFamily: true,
        language: true,
        slideCount: true,
        createdAt: true,
        updatedAt: true,
      },
      take: 50,
    });
    return NextResponse.json({ decks });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "ไม่สามารถโหลดรายการโปรเจกต์จาก Supabase ได้",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      deck: PresentationDeck;
      isPublic?: boolean;
    };
    const deck = body.deck;
    if (!deck?.id || !Array.isArray(deck.slides)) {
      return NextResponse.json(
        { error: "ข้อมูลสไลด์ไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const existing = await prisma.deck.findUnique({ where: { id: deck.id } });
    const shareSlug = existing?.shareSlug || makeShareSlug();
    const isPublic =
      typeof body.isPublic === "boolean"
        ? body.isPublic
        : existing?.isPublic ?? true;

    const saved = await prisma.deck.upsert({
      where: { id: deck.id },
      create: {
        id: deck.id,
        shareSlug,
        isPublic,
        title: deck.title || "Untitled Deck",
        subtitle: deck.subtitle || "",
        framework: deck.framework || "executive-qbr",
        themeId: deck.themeId || "executive-navy",
        fontFamily: deck.fontFamily || "plex",
        language: deck.language || "th",
        slideCount: deck.slides.length,
        deckJson: deck as unknown as Prisma.InputJsonValue,
      },
      update: {
        isPublic,
        title: deck.title || "Untitled Deck",
        subtitle: deck.subtitle || "",
        framework: deck.framework || "executive-qbr",
        themeId: deck.themeId || "executive-navy",
        fontFamily: deck.fontFamily || "plex",
        language: deck.language || "th",
        slideCount: deck.slides.length,
        deckJson: deck as unknown as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        shareSlug: true,
        isPublic: true,
        title: true,
        slideCount: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ deck: saved });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "ไม่สามารถบันทึกสไลด์ขึ้น Supabase ได้",
      },
      { status: 500 }
    );
  }
}
