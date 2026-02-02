# Personal Operating System - TODO

## Core Features

### CSV Import & Bank Integration
- [x] CSV import from NatWest, Monzo, Barclays
- [x] Intelligent bank format detection
- [x] Field mapping modal for column selection
- [x] Duplicate transaction detection
- [x] Save bank format preferences
- [ ] Multi-file upload support

### Calendar & Transaction View
- [x] Calendar interface showing daily spending totals
- [x] Click day to drill down into transactions
- [x] Distinguish income vs expenses visually
- [x] Transaction detail modal
- [x] Date range navigation (prev/next month)
- [x] Today highlight

### Transaction History
- [x] List view of all imported transactions
- [x] Filter by type (income/expense)
- [x] Filter by bank
- [x] Search by description
- [x] Transaction summary stats
- [ ] Filter by date range
- [ ] Filter by amount (min/max)
- [ ] Sort by date/amount
- [ ] Export filtered results

### Financial Projections
- [x] Calculate spending patterns (£X per day)
- [x] Project future balances (month/quarter/year)
- [x] Account for recurring expenses
- [ ] Fuel deduction as percentage
- [ ] Custom expense categories
- [ ] Visual projection charts

### Document Management
- [x] File upload with drag-and-drop
- [x] Tag documents with categories (#parking, #PCN)
- [x] Search documents by tag
- [x] Search documents by filename
- [x] View/download documents
- [x] Delete documents

### Recurring Expenses
- [ ] Auto-detect recurring transactions
- [ ] Manual recurring expense entry
- [ ] Edit recurring expenses
- [ ] Delete recurring expenses
- [ ] Include in projections

### Settings & Customization
- [ ] Visual settings panel
- [ ] Customize projection parameters
- [ ] Manage expense categories
- [ ] Manage document tags
- [ ] Export all data
- [ ] Import backup data

### Database & Sync
- [x] PostgreSQL schema with transactions table
- [x] Documents table with cloud storage
- [x] Projections table
- [x] Recurring expenses table
- [x] Real-time sync across devices
- [x] Full history preservation

### UI/UX
- [x] Clean, functional design
- [x] Mobile responsive
- [x] Loading states
- [x] Error handling
- [x] Success notifications
- [x] Empty states

## Testing
- [ ] CSV import with all bank formats
- [ ] Duplicate detection
- [ ] Calendar navigation
- [ ] Transaction filtering
- [ ] Document upload/tagging
- [ ] Cross-device sync
- [ ] Projection calculations


## Bug Fixes & Improvements
- [x] Fix bank detection - Monzo Business detected as NatWest
- [x] Exclude inter-account transfers (only show external transactions)
- [x] Add earnings input section to calendar
- [x] Show planned expenses on future dates
- [x] Enhanced transaction drill-down (already implemented, verify working)

## New Features
- [x] Document management with file upload
- [x] Searchable tags for documents
- [x] Financial forecasting based on spending patterns + current balance
- [x] AI chatbot for financial assistance (Groq-powered)


## Railway Deployment Setup
- [x] Create railway.json configuration
- [x] Set up Procfile for Railway
- [x] Create environment variables template
- [x] Write step-by-step deployment guide
- [x] Test configuration
