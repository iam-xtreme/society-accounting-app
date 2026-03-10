import type { GoogleDriveAdapter } from '../adapters/storage/GoogleDriveAdapter';
import { OAuth2Client } from 'google-auth-library';
import { config } from '../config';
import { encrypt } from '../utils/crypto';
import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import { SocietyRepository } from '../repositories/SocietyRepository';

export class DriveService {
  private societyRepo: SocietyRepository;

  constructor(private db: IDbAdapter, private storage: GoogleDriveAdapter) {
    this.societyRepo = new SocietyRepository(db);
  }

  getDriveAuthUrl(societyId: string): string {
    const oauth2 = new OAuth2Client(config.GOOGLE_CLIENT_ID, config.GOOGLE_CLIENT_SECRET, config.GOOGLE_REDIRECT_URI);
    const url = oauth2.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/drive.file'],
      state: societyId,
      prompt: 'consent',
    });
    return url;
  }

  async linkDrive(societyId: string, code: string): Promise<void> {
    const oauth2 = new OAuth2Client(config.GOOGLE_CLIENT_ID, config.GOOGLE_CLIENT_SECRET, config.GOOGLE_REDIRECT_URI);
    const { tokens } = await oauth2.getToken(code);
    if (!tokens.refresh_token) throw new Error('No refresh token returned. Ensure prompt=consent was used.');

    // Get the Google account email
    oauth2.setCredentials(tokens);
    const oauth2Api = (await import('googleapis')).google.oauth2({ version: 'v2', auth: oauth2 });
    const { data: profile } = await oauth2Api.userinfo.get();
    const email = profile.email ?? 'unknown';

    const encryptedToken = encrypt(tokens.refresh_token, config.ENCRYPTION_KEY);

    // Create root folder structure
    const { folderId: appRoot } = await this.storage.createFolder('Society Reporting App', undefined, societyId);
    const { folderId: societyRoot } = await this.storage.createFolder(
      (await this.societyRepo.findById(societyId))?.name ?? 'Society',
      appRoot,
      societyId
    );

    await this.societyRepo.linkDrive(societyId, email, encryptedToken, societyRoot);
  }
}
