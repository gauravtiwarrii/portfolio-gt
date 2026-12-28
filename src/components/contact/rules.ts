import { zodResolver } from "@hookform/resolvers/zod";
import { contactFields } from "@/lib/contact-rules";

export const rules = zodResolver(contactFields);
