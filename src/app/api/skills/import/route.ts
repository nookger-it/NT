import { NextRequest, NextResponse } from "next/server";

function toRawGithubUrl(input: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(input.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;

  if (parsed.hostname === "raw.githubusercontent.com") {
    return parsed.toString();
  }

  if (parsed.hostname === "github.com" || parsed.hostname === "www.github.com") {
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    const [owner, repo, mode, branch, ...rest] = parts;
    if (mode === "blob" && branch && rest.length > 0) {
      return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${rest.join("/")}`;
    }
    if (mode === "tree" && branch) {
      const pathPrefix = rest.length > 0 ? `${rest.join("/")}/` : "";
      return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${pathPrefix}SKILL.md`;
    }
    if (parts.length === 2) {
      return `https://raw.githubusercontent.com/${owner}/${repo}/main/SKILL.md`;
    }
  }

  return null;
}

function parseSkillMarkdown(raw: string, fallbackName: string) {
  let name = fallbackName;
  let description = "นำเข้าสกิลจาก GitHub SKILL.md";
  let body = raw.trim();

  const fmMatch = body.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?([\s\S]*)$/);
  if (fmMatch) {
    const fm = fmMatch[1];
    body = fmMatch[2].trim();
    const nameMatch = fm.match(/^name:\s*(.+)$/m);
    const descMatch = fm.match(/^description:\s*(.+)$/m);
    if (nameMatch) name = nameMatch[1].replace(/^["']|["']$/g, "").trim();
    if (descMatch) description = descMatch[1].replace(/^["']|["']$/g, "").trim();
  } else {
    const h1 = body.match(/^#\s+(.+)$/m);
    if (h1) name = h1[1].trim();
  }

  // Keep prompt payload focused (< 8000 chars) so LLM context stays clean
  const instructions = body.slice(0, 8000);
  return { name, description, instructions };
}

export async function POST(req: NextRequest) {
  try {
    const { url } = (await req.json()) as { url?: string };
    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "กรุณาระบุลิงก์ GitHub ของไฟล์ SKILL.md" },
        { status: 400 }
      );
    }

    const rawUrl = toRawGithubUrl(url);
    if (!rawUrl) {
      return NextResponse.json(
        {
          error:
            "รองรับเฉพาะลิงก์ https://github.com/... หรือ https://raw.githubusercontent.com/...",
        },
        { status: 400 }
      );
    }

    const res = await fetch(rawUrl, {
      headers: { Accept: "text/plain, text/markdown" },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          error: `ไม่พบไฟล์ที่ลิงก์นี้ (HTTP ${res.status}) — ลองระบุลิงก์ตรงถึงไฟล์ SKILL.md`,
        },
        { status: 404 }
      );
    }

    const text = await res.text();
    const fallbackName =
      rawUrl.split("/").slice(-3, -1).join(" / ") || "GitHub Skill";
    const parsed = parseSkillMarkdown(text, fallbackName);

    return NextResponse.json({
      skill: {
        name: parsed.name,
        nameTh: parsed.name,
        category: "custom",
        description: parsed.description.slice(0, 220),
        author: "GitHub Import",
        sourceUrl: url.trim(),
        instructions: parsed.instructions,
        enabled: true,
        badgeColor: "#0EA5E9",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "นำเข้าสกิลจาก GitHub ไม่สำเร็จ",
      },
      { status: 500 }
    );
  }
}
