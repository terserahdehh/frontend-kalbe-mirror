import { NextResponse } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
const CSV_PATH = "/csv/export/";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const filename = body.filename;
    const data = body.data;

    const resp = await fetch(`${DJANGO_BASE}${CSV_PATH}`, {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!resp.ok) {
      const errorText = await resp.text();
      return NextResponse.json(
        { error: errorText || "CSV export failed" }, 
        { status: resp.status }
      );
    }

    const csvBuffer = await resp.arrayBuffer();
    
    const csvFilename = filename 
      ? `${filename.replace(/\.[^.]+$/, '')}.csv`
      : 'export.csv';
    
    return new NextResponse(csvBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${csvFilename}"`,
      },
    });

  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
