import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/dbConnect"
import User from "@/models/User"

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
  const filter = searchParams.get("filter") || "all";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1") || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10") || 10));
  const skip = (page - 1) * limit;

  const query: any = {};
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } }
    ];
  }
  if (filter === 'premium') query.plan = 'premium';
  if (filter === 'free') query.plan = 'free';
  if (filter === 'banned') query.isBanned = true;

  const users = (User as any).find ? await (User as any).find(query).sort({ createdAt: -1 }).skip(skip).limit(limit) : [];
  const total = (User as any).countDocuments ? await (User as any).countDocuments(query) : 0;

  return NextResponse.json({ users, total, page, totalPages: Math.ceil(total / limit) || 1 });
}
