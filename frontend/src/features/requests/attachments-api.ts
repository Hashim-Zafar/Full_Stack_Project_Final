import { api } from "../../api/client";

export function uploadAttachment(requestId: string, file: File, attachmentType: "PROBLEM" | "BEFORE" | "AFTER") {
  const form = new FormData();
  form.set("file", file);
  form.set("attachmentType", attachmentType);
  return api(`/requests/${requestId}/attachments`, "POST", form);
}
