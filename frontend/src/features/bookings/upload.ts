import { api } from "../../api/client";
export function uploadAttachment(id: string, file: File, type = "PROBLEM") {
  const form = new FormData();
  form.set("file", file);
  form.set("attachmentType", type);
  return api("/requests/" + id + "/attachments", "POST", form);
}

export const uploadProblem = (id: string, file: File) =>
  uploadAttachment(id, file);
