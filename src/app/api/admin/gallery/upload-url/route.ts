import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/helpers";
import { BUCKETS, buildPublicUrl, getPresignedUploadUrl } from "@/lib/storage";

export async function POST(req: Request) {
  await requireRole(["admin"]);
  const { fileName, contentType } = await req.json();

  const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `gallery/${Date.now()}-${safeName}`; // ← match your news banner key prefix

  const result = await getPresignedUploadUrl(
    "public", // ← same bucket as news banners
    key,
    contentType,
  );

  return NextResponse.json({
    uploadUrl:   result,
    key:         key,
    contentType: contentType,
    publicUrl:   buildPublicUrl(BUCKETS.public, key),
  });
}