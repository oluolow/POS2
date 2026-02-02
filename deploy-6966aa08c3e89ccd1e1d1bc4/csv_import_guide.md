# CSV Import Guide

## How to Import Your Bank Statements

### Step 1: Download CSVs from Your Banks

**Monzo Business:**
1. Open Monzo app
2. Go to Account → Statements
3. Select date range
4. Download as CSV

**Monzo Personal:**
1. Same as above
2. Download from your personal account

**Barclays:**
1. Log into online banking
2. Go to Statements
3. Select account
4. Export as CSV

**NatWest:**
1. Log into online banking
2. Go to Statements & Documents
3. Select account
4. Download transactions as CSV

### Step 2: Import into Cash Flow Calendar

1. Click **"📤 Import CSV"** button in the app
2. Select one or more CSV files
3. For each file, choose the account:
   - **1** = Monzo Business (Uber payments)
   - **2** = Monzo Personal (Dad/Citywide payments)
   - **3** = Barclays (Bolt payments)
   - **4** = NatWest (Minicab/Ridde payments)
4. Click OK
5. Done! Transactions are automatically added to your calendar

### What Happens During Import:

The app automatically:
- ✅ Reads all transactions from the CSV
- ✅ Detects income vs expenses (positive = income, negative = expense)
- ✅ Categorizes by source:
  - Uber → Uber column
  - Bolt → Bolt column
  - Minicab/Ridde/Citywide → Other column
- ✅ Sums up expenses from both Monzo accounts
- ✅ Groups transactions by date
- ✅ Updates your calendar with real data

### CSV Format Support:

The app works with standard bank CSV formats that include:
- Date column
- Description/Merchant column
- Amount column
- Balance column (optional)

Different banks have different formats - the app automatically detects the columns.

### Tips:

1. **Import all 4 accounts** to see your complete financial picture
2. **Re-import anytime** - new data is added to existing entries
3. **Clear imported data** if you need to start fresh (button appears after import)
4. **Manual edits are preserved** - imported data is added, not replaced
5. **Download recent statements** (last 30-90 days) for best results

### Troubleshooting:

**"No transactions imported"**
- Check the CSV file opens correctly in Excel/Numbers
- Make sure it has Date and Amount columns
- Try selecting a different account type

**"Wrong amounts in wrong columns"**
- The app categorizes based on description keywords
- You can manually edit any cell after import
- Click the cell → enter correct amount → done

**"Duplicate transactions"**
- If you import the same CSV twice, amounts will double
- Use "Clear Imported Data" button to reset
- Then re-import fresh CSVs

### Privacy & Security:

- ✅ All data stays on YOUR device (localStorage)
- ✅ No data sent to any server
- ✅ CSVs are processed in your browser only
- ✅ No one else can see your transactions
- ⚠️ Use CSV export regularly to backup your data
