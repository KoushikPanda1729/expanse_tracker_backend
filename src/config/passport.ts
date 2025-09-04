import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { User } from '../models';

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID!,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  callbackURL: "/api/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findOne({ 
      $or: [
        { googleId: profile.id },
        { email: profile.emails?.[0]?.value }
      ]
    });

    if (user) {
      if (!user.googleId) {
        user.googleId = profile.id;
        user.isVerified = true;
        await user.save();
      }
      return done(null, user);
    }

    user = await User.create({
      googleId: profile.id,
      name: profile.displayName,
      email: profile.emails?.[0]?.value,
      profileImage: profile.photos?.[0]?.value,
      isVerified: true,
      password: Math.random().toString(36).slice(-8)
    });

    return done(null, user);
  } catch (error) {
    return done(error, null);
  }
}));

passport.serializeUser((user: any, done) => {
  done(null, user._id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

export default passport;