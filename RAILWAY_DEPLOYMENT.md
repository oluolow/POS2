# Railway Deployment Guide for Personal OS

This guide will help you deploy your Personal OS to Railway for reliable, always-on hosting.

## Prerequisites

1. GitHub account (you already have this)
2. Railway account (free, no credit card required)
3. Groq API key (free from https://console.groq.com)

---

## Step 1: Sign Up for Railway

1. Go to https://railway.app
2. Click "Login" and sign in with your GitHub account
3. Authorize Railway to access your GitHub repositories

---

## Step 2: Create a New Project

1. Click "New Project" in Railway dashboard
2. Select "Deploy from GitHub repo"
3. Choose your repository: `oluolow/PERSONALOS`
4. Railway will automatically detect it's a Node.js app

---

## Step 3: Add PostgreSQL Database

1. In your Railway project, click "+ New"
2. Select "Database" → "PostgreSQL"
3. Railway will automatically create a database and set the `DATABASE_URL` environment variable
4. **Important:** Wait for the database to finish provisioning (green checkmark)

---

## Step 4: Set Up Environment Variables

1. Click on your app service (not the database)
2. Go to the "Variables" tab
3. Add these environment variables:

### Required Variables:

```
GROQ_API_KEY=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
JWT_SECRET=your_random_secret_here_make_it_long_and_random_123456789
NODE_ENV=production
PORT=3000
```

### Generate JWT_SECRET:
Run this in your terminal or use an online generator:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Optional Variables (for file upload - can skip for now):

If you want document upload to work, you'll need S3-compatible storage:

**Option 1: Cloudflare R2 (Recommended - Free 10GB)**
1. Sign up at https://dash.cloudflare.com/sign-up
2. Go to R2 Object Storage
3. Create a bucket
4. Get API credentials

```
AWS_ACCESS_KEY_ID=your_r2_access_key
AWS_SECRET_ACCESS_KEY=your_r2_secret_key
AWS_REGION=auto
AWS_S3_BUCKET=your-bucket-name
AWS_S3_ENDPOINT=https://your-account-id.r2.cloudflarestorage.com
```

**Option 2: Backblaze B2 (Free 10GB)**
1. Sign up at https://www.backblaze.com/b2/sign-up.html
2. Create a bucket
3. Get application key

```
AWS_ACCESS_KEY_ID=your_b2_key_id
AWS_SECRET_ACCESS_KEY=your_b2_application_key
AWS_REGION=us-west-000
AWS_S3_BUCKET=your-bucket-name
AWS_S3_ENDPOINT=https://s3.us-west-000.backblazeb2.com
```

---

## Step 5: Deploy

1. Railway will automatically start building and deploying your app
2. Wait for the build to complete (usually 2-5 minutes)
3. Once deployed, Railway will give you a public URL like: `https://personalos-production.up.railway.app`

---

## Step 6: Run Database Migrations

1. In Railway dashboard, click on your app service
2. Go to "Settings" tab
3. Scroll down to "Deploy" section
4. Under "Build Command", add: `pnpm install && pnpm run build && pnpm db:push`
5. Click "Redeploy" to run migrations

---

## Step 7: Access Your App

1. Click on your app service in Railway
2. Go to "Settings" tab
3. Find "Domains" section
4. Click "Generate Domain" to get a public URL
5. Open the URL in your browser - your Personal OS is live! 🎉

---

## Troubleshooting

### Build Fails
- Check the "Deployments" tab for error logs
- Ensure all environment variables are set correctly
- Make sure PostgreSQL database is fully provisioned

### App Crashes on Start
- Check that `DATABASE_URL` is set (Railway should do this automatically)
- Verify `JWT_SECRET` is set
- Check deployment logs for specific errors

### Database Connection Errors
- Ensure you've run `pnpm db:push` (Step 6)
- Check that PostgreSQL service is running
- Verify `DATABASE_URL` environment variable exists

### Document Upload Not Working
- This requires S3 storage setup (Step 4 optional variables)
- You can skip this initially and add it later
- The rest of the app will work fine without it

---

## Updating Your App

Whenever you push changes to GitHub:
1. Railway automatically detects the changes
2. Rebuilds and redeploys your app
3. Zero downtime deployment

---

## Cost

Railway offers:
- **$5 free credit per month** (no credit card required)
- This is enough for a small personal app
- If you exceed the free tier, they'll ask for payment details

Your Personal OS should stay well within the free tier for personal use.

---

## Custom Domain (Optional)

1. In Railway, go to your app's "Settings"
2. Scroll to "Domains"
3. Click "Custom Domain"
4. Follow instructions to point your domain to Railway

---

## Need Help?

If you encounter any issues:
1. Check Railway's deployment logs
2. Verify all environment variables are correct
3. Ensure database migrations ran successfully
4. Check that your Groq API key is valid

Your app is now live and accessible 24/7! 🚀
