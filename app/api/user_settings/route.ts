// This file is deprecated - use specific endpoints:
// /api/user_settings/change-password for password changes
// /api/user_settings/profile for profile data

import { NextResponse } from "next/server"

export async function GET() {
  return NextResponse.json(
    { 
      error: "Deprecated endpoint",
      message: "Use /api/user_settings/profile for profile data"
    },
    { status: 410 }
  )
}

export async function POST() {
  return NextResponse.json(
    { 
      error: "Deprecated endpoint", 
      message: "Use /api/user_settings/change-password for password changes"
    },
    { status: 410 }
  )
}