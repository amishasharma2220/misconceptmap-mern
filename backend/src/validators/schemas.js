import { z } from "zod";

// ---------- auth ----------
export const registerBody = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const updateMeBody = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
});

// ---------- practice ----------
const subjectCode = z.string().trim().toUpperCase().regex(/^[A-Z]{2,10}$/, "Invalid subject code");

export const subjectParam = z.object({ code: subjectCode });

export const nextQuery = z.object({
  subject: subjectCode,
  skip: z.string().max(60).optional(),
});

export const answerBody = z
  .object({
    questionKey: z.string().min(1, "questionKey is required").max(60),
    selected: z.array(z.number().int().min(0)).max(10).optional(),
    value: z.number().finite().optional(),
  })
  .refine((b) => b.selected !== undefined || b.value !== undefined, "Send selected options or a value");
