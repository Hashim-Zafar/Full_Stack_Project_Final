import { api } from "../../api/client";
export function uploadProblem(id: string, file: File) {
  const form = new FormData();
  form.set("file", file);
  form.set("attachmentType", "PROBLEM");
  return api("/requests/" + id + "/attachments", "POST", form);
}
