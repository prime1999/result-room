import "server-only";
import { google } from "googleapis";

/**
 * Server-side Google Drive folder sharing.
 *
 * The service account must have permission to manage sharing on the target folder.
 * The folder ID is supplied by the caller so this helper can be reused by products.
 */
function getDriveClient() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\\n");

  if (!clientEmail || !privateKey) {
    throw new Error("Google Drive is not configured. Set GOOGLE_CLIENT_EMAIL and GOOGLE_PRIVATE_KEY.");
  }

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/drive"],
  });

  return google.drive({ version: "v3", auth });
}

export async function grantResultRoomDriveAccess(folderId: string, userEmail: string) {
  if (!folderId) throw new Error("A Google Drive folder ID is required.");
  if (!userEmail) throw new Error("A participant email is required.");

  const drive = getDriveClient();
  const existing = await drive.permissions.list({
    fileId: folderId,
    fields: "permissions(id,type,emailAddress,role)",
    supportsAllDrives: true,
  });
  const existingPermission = existing.data.permissions?.find(
    (permission) =>
      permission.type === "user" &&
      permission.emailAddress?.toLowerCase() === userEmail.toLowerCase(),
  );
  if (existingPermission) return existingPermission;

  const response = await drive.permissions.create({
    fileId: folderId,
    requestBody: {
      type: "user",
      role: "reader",
      emailAddress: userEmail,
    },
    sendNotificationEmail: true,
    fields: "id",
    supportsAllDrives: true,
  });

  return response.data;
}
