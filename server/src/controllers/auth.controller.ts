import type { Request, Response } from "express";
import { google } from "googleapis";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { buildGoogleAuthUrl, createOAuthClient } from "../services/googleOAuth.js";
import { sessionCookieName } from "../middleware/requireAuth.js";
import { sessionCookieOptions, signSessionToken } from "../services/jwt.js";
import { seedDemoUserAndInbox } from "../services/demoData.js";

export function startGoogleAuth(_req: Request, res: Response) {
  const authUrl = buildGoogleAuthUrl();
  res.redirect(authUrl);
}

export async function googleOAuthCallback(req: Request, res: Response) {
  const code = req.query.code;
  if (typeof code !== "string" || !code.length) {
    res.redirect(`${env.CLIENT_URL}?auth=error`);
    return;
  }

  try {
    const oauthClient = createOAuthClient();
    const tokenResponse = await oauthClient.getToken(code);
    const tokens = tokenResponse.tokens;

    if (!tokens.access_token) {
      throw new Error("Google did not return an access token");
    }

    oauthClient.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: "v2", auth: oauthClient });
    const profileResponse = await oauth2.userinfo.get();
    const profile = profileResponse.data;

    if (!profile.id || !profile.email) {
      throw new Error("Google account did not return required identity fields");
    }

    const existingUser = await prisma.user.findUnique({
      where: { googleId: profile.id },
    });

    const tokenExpiry =
      typeof tokens.expiry_date === "number" ? new Date(tokens.expiry_date) : null;

    const user = existingUser
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            email: profile.email,
            name: profile.name ?? existingUser.name,
            avatarUrl: profile.picture ?? existingUser.avatarUrl,
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token ?? existingUser.refreshToken,
            tokenExpiry,
          },
        })
      : await prisma.user.create({
          data: {
            googleId: profile.id,
            email: profile.email,
            name: profile.name ?? null,
            avatarUrl: profile.picture ?? null,
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token ?? "",
            tokenExpiry,
          },
        });

    const sessionToken = signSessionToken(user);
    res.cookie(sessionCookieName, sessionToken, sessionCookieOptions);
    res.redirect(`${env.CLIENT_URL}?auth=success`);
  } catch (error) {
    res.clearCookie(sessionCookieName);
    res.redirect(`${env.CLIENT_URL}?auth=error`);
  }
}

export async function getCurrentUser(req: Request, res: Response) {
  const subscription = await prisma.subscription.findUnique({
    where: { userId: req.user!.id },
  });

  res.json({
    user: {
      id: req.user!.id,
      email: req.user!.email,
      name: req.user!.name,
      avatarUrl: req.user!.avatarUrl,
    },
    subscription: {
      status: subscription?.status ?? "INACTIVE",
      currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
      priceId: subscription?.priceId ?? null,
    },
  });
}

export function logout(req: Request, res: Response) {
  res.clearCookie(sessionCookieName, {
    ...sessionCookieOptions,
    maxAge: undefined,
  });
  req.user = undefined;
  res.status(204).send();
}

export async function loginAsDemoUser(_req: Request, res: Response) {
  const demoUser = await seedDemoUserAndInbox();
  const sessionToken = signSessionToken(demoUser);
  res.cookie(sessionCookieName, sessionToken, sessionCookieOptions);

  res.json({
    ok: true,
    user: {
      id: demoUser.id,
      email: demoUser.email,
      name: demoUser.name,
    },
  });
}
