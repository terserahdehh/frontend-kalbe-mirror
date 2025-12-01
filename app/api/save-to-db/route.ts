import { NextResponse } from "next/server"

const DB_SAVE_PATH = "/save-to-database/create/"
const PATIENT_CREATE_PATH = "/patient/create/"

export async function POST(req: Request) {
  try {
    const DJANGO_BASE = process.env.DJANGO_BASE_URL
      if (!DJANGO_BASE) {
      throw new Error("DJANGO_BASE_URL not defined")
    }
    const body = await req.json()

    const payload = {
      name: body.name || "ocr-extraction",
      source_json: body.source_json || body.data || {},
    }

    console.log("Saving to database:", `${DJANGO_BASE}${DB_SAVE_PATH}`)

    // Save to database
    const resp = await fetch(`${DJANGO_BASE}${DB_SAVE_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    if (!resp.ok) {
      const errorText = await resp.text()
      console.error("Database save failed:", resp.status, errorText)
      return NextResponse.json(
        { 
          error: "Database save failed", 
          details: errorText,
          status: resp.status 
        }, 
        { status: resp.status }
      )
    }

    const result = await resp.json()
    console.log("Database save successful:", result)

    // Create patient record
    let patientId = null
    let patientError = null
    try {
      console.log("Creating patient record:", `${DJANGO_BASE}${PATIENT_CREATE_PATH}`)
      
      const patientResp = await fetch(`${DJANGO_BASE}${PATIENT_CREATE_PATH}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload.source_json),
      })

      if (patientResp.ok) {
        const patientData = await patientResp.json()
        patientId = patientData.patient_id
        console.log("Patient created successfully:", patientId)
      } else {
        const errorText = await patientResp.text()
        patientError = `Patient creation failed (${patientResp.status}): ${errorText}`
        console.error(patientError)
      }
    } catch (patientErr: any) {
      patientError = `Patient creation error: ${patientErr.message || String(patientErr)}`
      console.error(patientError, patientErr)
    }

    return NextResponse.json({ 
      ...result, 
      patient_id: patientId,
      patient_error: patientError 
    }, { status: 200 })
  } catch (err: any) {
    console.error("Save-to-db route error:", err)
    return NextResponse.json({ 
      error: "Internal server error", 
      details: err.message || String(err),
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    }, { status: 500 })
  }
}
