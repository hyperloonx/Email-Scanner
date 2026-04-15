import { Request, Response } from 'express';
import { getAuthUrl, getTokensFromCode, getUserInfo } from '../services/googleAuth';
import { prisma } from '../config/database';
import { config } from '../config';

export async function googleLogin(_req: Request, res: Response) {
  try {
    const url = getAuthUrl();
    res.json({ url });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate auth URL' });
  }
}

export async function googleCallback(req: Request, res: Response) {
  const { code, error } = req.query;

  if (error) {
    return res.redirect(`${config.frontendUrl}/auth/error?message=${error}`);
  }

  if (!code || typeof code !== 'string') {
    return res.redirect(`${config.frontendUrl}/auth/error?message=missing_code`);
  }

  try {
    const tokens = await getTokensFromCode(code);
    const userInfo = await getUserInfo(tokens.access_token!);

    if (!userInfo.email) {
      return res.redirect(`${config.frontendUrl}/auth/error?message=no_email`);
    }

    // Upsert user in database
    const user = await prisma.user.upsert({
      where: { googleId: userInfo.id! },
      update: {
        email: userInfo.email,
        name: userInfo.name,
        picture: userInfo.picture,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? undefined,
        tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
      },
      create: {
        googleId: userInfo.id!,
        email: userInfo.email,
        name: userInfo.name,
        picture: userInfo.picture,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? undefined,
        tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
      },
    });

    // Set session
    (req.session as any).userId = user.id;

    res.redirect(`${config.frontendUrl}/dashboard`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect(`${config.frontendUrl}/auth/error?message=auth_failed`);
  }
}

export async function getMe(req: Request, res: Response) {
  const userId = (req.session as any)?.userId;
  if (!userId) return res.status(401).json({ error: 'Not authenticated' });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      picture: true,
      subscriptionStatus: true,
      subscriptionPlan: true,
      subscriptionEnd: true,
      scanFrequency: true,
      maxEmailsPerScan: true,
      autoSummarize: true,
      priorityEnabled: true,
      notificationsEnabled: true,
      createdAt: true,
    },
  });

  if (!user) return res.status(401).json({ error: 'User not found' });
  res.json(user);
}

export async function logout(req: Request, res: Response) {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: 'Failed to logout' });
    res.json({ success: true });
  });
}
