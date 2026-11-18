import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function errorResponse(error: unknown) {
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "Please check the form fields.", details: error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  if (error instanceof Error && error.message.includes("duplicate key")) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  console.error("API request failed:", error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export function validationError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
