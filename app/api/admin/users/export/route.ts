import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/dbConnect"
import User from "@/models/User"

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function isAdminAuthorized(req: NextRequest): boolean {
  const adminSecret = process.env.ADMIN_API_SECRET || process.env.AUTH_SESSION_SECRET;
  if (!adminSecret) return false;
  const auth = req.headers.get("authorization") || "";
  return auth === `Bearer ${adminSecret}`;
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const rawSearch = searchParams.get("search") || "";
  const search = rawSearch ? escapeRegex(rawSearch.slice(0, 100)) : "";

  const query: any = { plan: "premium" }; // Export only premium users
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } }
    ];
    query.plan = "premium"; // Keep premium filter
  }

  const users: any[] = (User as any).find ? await (User as any).find(query).sort({ createdAt: -1 }) : [];

  // Create CSV safely
  const header = "Name,Email,Plan,Chats,Status,Joined Date,Premium Until\n";
  const rows = users.map(u => 
    [
      escapeCsvCell(u.name),
      escapeCsvCell(u.email),
      escapeCsvCell(u.plan),
      Number(u.chats || 0),
      escapeCsvCell(u.isBanned ? 'Banned' : 'Active'),
      escapeCsvCell(new Date(u.createdAt).toLocaleDateString()),
      escapeCsvCell(u.premiumUntil ? new Date(u.premiumUntil).toLocaleDateString() : '-'),
    ].join(",")
  ).join("\n");

  const csv = header + rows;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="premium-users-${new Date().toISOString().slice(0,10)}.csv"`
    }
  });
}
