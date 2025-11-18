import { NextResponse } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
const CSV_PATH = "/csv/export/";


export async function POST(req: Request) {
  try {
    const body = await req.text();

    const resp = await fetch(`${DJANGO_BASE}${CSV_PATH}`, {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
      },
      body: body,
    });

    if (!resp.ok) {
      const errorText = await resp.text();
      return NextResponse.json(
        { error: errorText || "CSV export failed" }, 
        { status: resp.status }
      );
    }

    const csvBuffer = await resp.arrayBuffer();
    
    const contentDisposition = resp.headers.get('content-disposition') || 'attachment; filename="export.csv"';
    
    return new NextResponse(csvBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': contentDisposition,
      },
    });

  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
