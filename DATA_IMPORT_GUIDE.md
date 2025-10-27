# 📤 Data Import Feature - User Guide

## ✨ New Feature: Upload Your Own Cloud Bills!

Perfect for users who don't have direct cloud account integration but want to use CloudSaver AI with their own billing data.

---

## 🎯 What This Feature Does

Allows users to **upload their own cloud cost data** from CSV, Excel, or JSON files and see it visualized instantly in the dashboard with:

✅ **Cost trends and analytics**
✅ **AI-powered recommendations**
✅ **Budget tracking**
✅ **Cost forecasting**
✅ **Service breakdowns**
✅ **Regional analysis**

---

## 🚀 How to Access

1. Login to CloudSaver AI
2. Click **"Import Data"** in the sidebar (Upload icon)
3. Follow the 4-step wizard

---

## 📋 4-Step Import Process

### Step 1: Upload File
- **Supported Formats**: CSV, Excel (.xlsx, .xls), JSON
- **Max File Size**: Unlimited (browser memory dependent)
- **Download sample templates** to see expected format
- Drag & drop or click to browse

### Step 2: Map Columns
- **Auto-detection**: Automatically matches your column names
- **Required Fields**:
  - Date (transaction date)
  - Service (EC2, S3, RDS, etc.)
  - Cost (amount in dollars)
- **Optional Fields**:
  - Provider (AWS, Azure, GCP)
  - Region (us-east-1, etc.)
  - Resource (instance ID, bucket name)

### Step 3: Preview Data
- See the first 5 records
- Verify mapping is correct
- Check data formatting
- Review total record count

### Step 4: Import Complete
- Data is stored locally (localStorage)
- Immediately available in dashboard
- Auto-redirect to dashboard
- All features enabled

---

## 📊 Sample Data Format

### CSV Example:
```csv
Date,Provider,Service,Region,Resource,Cost
2024-10-01,AWS,EC2,us-east-1,i-0abc123,145.50
2024-10-01,AWS,RDS,us-east-1,db-prod-01,280.00
2024-10-01,AWS,S3,us-west-2,backup-bucket,45.30
2024-10-02,Azure,Virtual Machines,East US,vm-web-01,120.00
2024-10-02,GCP,Compute Engine,us-central1,instance-1,89.50
```

### Excel/JSON Format:
Same structure as CSV with columns:
- **Date**: YYYY-MM-DD format
- **Provider**: AWS | Azure | GCP | Render | Netlify
- **Service**: Service name (EC2, S3, RDS, etc.)
- **Region**: Cloud region
- **Resource**: Resource identifier
- **Cost**: Numeric value (no $ symbol)

---

## 📥 Download Sample Files

**Built-in templates available:**

1. **Sample CSV** - Click "Download Sample CSV"
   - Pre-filled with example data
   - Shows proper formatting
   - Ready to edit with your data

2. **Sample Excel** - Click "Download Sample Excel"
   - Professional spreadsheet format
   - Multiple services included
   - Easy to customize

---

## 💡 Use Cases

### 1. **Testing the Platform**
- No cloud account needed
- Use sample data immediately
- Explore all features
- Perfect for demos

### 2. **Historical Data Analysis**
- Import past billing data
- Identify cost trends
- Compare periods
- Find optimization opportunities

### 3. **Multi-Cloud Consolidation**
- Combine AWS, Azure, GCP bills
- Unified view of all costs
- Cross-platform analysis
- Single dashboard for everything

### 4. **Custom Data Sources**
- SaaS subscriptions
- On-premise costs
- Third-party services
- Any cost data in tabular format

### 5. **Offline Analysis**
- Work without API access
- Local data processing
- Privacy-focused
- No cloud credentials needed

---

## 🎨 What Happens After Import

### Dashboard Updates:
- **Total Cost** - Sum of all costs
- **Cost Trend Chart** - Daily/monthly visualization
- **Service Breakdown** - Pie chart by service
- **Regional Costs** - Map view of spending
- **Top Services** - Highest cost items

### Recommendations Page:
- AI analyzes your data
- Identifies waste patterns
- Suggests optimizations
- Calculates potential savings

### Forecasts Page:
- Predicts future costs
- Shows trend lines
- Confidence intervals
- Budget projections

### Budgets Page:
- Create budgets based on your data
- Track actual vs planned
- Alert thresholds
- Progress visualization

---

## 🔒 Data Privacy & Storage

### Where is Your Data Stored?
- **LocalStorage** (browser-only)
- **Not sent to any server**
- **Private to your browser**
- **Cleared when you logout**

### Security:
- ✅ No server upload
- ✅ Client-side processing
- ✅ No data transmission
- ✅ No third-party access
- ✅ Full privacy control

### Data Persistence:
- Saved until you clear browser data
- Available across page refreshes
- Can be overwritten by new import
- Delete by clearing browser storage

---

## 📝 Column Mapping Guide

### Auto-Detection Keywords:

**Date Column** detected by:
- "date", "time", "timestamp", "day"

**Service Column** detected by:
- "service", "product", "resource_type"

**Provider Column** detected by:
- "provider", "cloud", "platform", "vendor"

**Cost Column** detected by:
- "cost", "charge", "amount", "price", "spend"

**Region Column** detected by:
- "region", "location", "zone", "datacenter"

**Resource Column** detected by:
- "resource", "instance", "id", "identifier"

### Manual Mapping:
If auto-detection fails, manually select from dropdowns.

---

## 🎯 Tips for Best Results

### 1. **Clean Your Data First**
- Remove empty rows
- Ensure consistent date format
- Use numeric values for costs (no $ symbols)
- Fill missing provider/region if possible

### 2. **Date Formats Supported**
- YYYY-MM-DD (recommended)
- MM/DD/YYYY
- DD/MM/YYYY
- ISO 8601 format

### 3. **Cost Values**
- Use numbers only: `145.50`
- Not: `$145.50` or `145.50 USD`
- Decimal separator: `.` (period)
- No thousand separators

### 4. **Service Names**
- Use standard names: EC2, S3, RDS
- Consistency matters for analysis
- Abbreviations OK
- Group similar services

### 5. **File Size**
- Larger files may take longer to process
- Recommend < 10,000 rows for smooth UX
- Break large files into months
- Import historical data separately

---

## 🆘 Troubleshooting

### Problem: "Error parsing file"
**Solutions:**
- Check file format (CSV, Excel, JSON)
- Ensure proper encoding (UTF-8)
- Remove special characters
- Verify file isn't corrupted

### Problem: "No columns detected"
**Solutions:**
- First row must be headers
- Headers must not be empty
- Check for hidden characters
- Re-export from source

### Problem: "Mapping failed"
**Solutions:**
- At least Date, Service, Cost required
- Check column names match your file
- Manually select from dropdowns
- Use sample file as template

### Problem: "Data not showing in dashboard"
**Solutions:**
- Hard refresh: Ctrl+F5
- Check localStorage enabled
- Clear cache and re-import
- Verify cost values are numeric

### Problem: "Wrong calculations"
**Solutions:**
- Ensure cost column has numbers only
- Remove currency symbols
- Check decimal separators
- Verify date formats

---

## 🔄 Re-importing Data

### To Replace Data:
1. Go to Import Data page
2. Upload new file
3. Complete mapping wizard
4. New data overwrites old data

### To Keep Old Data:
- Currently, each import replaces previous data
- Feature update planned for appending data
- Workaround: Combine files before import

---

## 📊 Example Use Cases

### Use Case 1: Startup Demo
**Goal**: Show investors how to track cloud costs

**Steps:**
1. Download sample Excel file
2. Customize with fictional company data
3. Import to CloudSaver AI
4. Present beautiful dashboards
5. Show AI recommendations

### Use Case 2: Multi-Cloud Business
**Goal**: Consolidate AWS + Azure + GCP bills

**Steps:**
1. Export bills from each provider
2. Combine into single CSV
3. Add "Provider" column
4. Import to CloudSaver
5. View unified analytics

### Use Case 3: Historical Analysis
**Goal**: Analyze last 12 months of spending

**Steps:**
1. Export historical billing data
2. Format as CSV with dates
3. Import to CloudSaver
4. View cost trends
5. Identify optimization opportunities

---

## 🎨 Visual Guide

### Upload Screen
```
┌─────────────────────────────────────┐
│  📤 Upload Your Cloud Billing Data  │
│                                     │
│  ┌─────────────────────────────┐   │
│  │                             │   │
│  │    Drag & Drop File Here    │   │
│  │          or Click           │   │
│  │                             │   │
│  └─────────────────────────────┘   │
│                                     │
│  Supports: CSV, Excel, JSON         │
└─────────────────────────────────────┘
```

### Mapping Screen
```
┌──────────────────────────────────────┐
│  Map Your Columns                    │
│                                      │
│  Date *      → [ Select Column ▼ ]  │
│  Service *   → [ Select Column ▼ ]  │
│  Cost *      → [ Select Column ▼ ]  │
│  Provider    → [ Select Column ▼ ]  │
│  Region      → [ Select Column ▼ ]  │
│  Resource    → [ Select Column ▼ ]  │
│                                      │
│  * Required fields                   │
└──────────────────────────────────────┘
```

---

## 🚀 Future Enhancements (Planned)

- [ ] **Append mode** - Add to existing data
- [ ] **Multiple file upload** - Batch import
- [ ] **Scheduled imports** - Auto-refresh
- [ ] **Cloud sync** - Save to backend
- [ ] **Data export** - Download processed data
- [ ] **Advanced filtering** - During import
- [ ] **Data validation** - Auto-fix common issues
- [ ] **Template library** - More sample files

---

## 📚 Related Documentation

- `README.md` - Project overview
- `DEMO_DATA_GUIDE.md` - Built-in demo data
- `DEMO_QUICK_START.md` - Quick demo guide
- `CHATBOT_SETUP.md` - AI assistant setup

---

## ✅ Feature Summary

| Feature | Status |
|---------|--------|
| CSV Import | ✅ Supported |
| Excel Import | ✅ Supported |
| JSON Import | ✅ Supported |
| Auto Column Detection | ✅ Supported |
| Manual Mapping | ✅ Supported |
| Data Preview | ✅ Supported |
| Sample Templates | ✅ Supported |
| Client-side Processing | ✅ Supported |
| Dashboard Integration | ✅ Supported |
| AI Recommendations | ✅ Supported |

---

## 🎉 Get Started Now!

1. **Navigate to Import Data** in the sidebar
2. **Download a sample file** to see the format
3. **Edit it with your own data**
4. **Upload and map columns**
5. **View your beautiful dashboard!**

**No cloud accounts needed. No API keys required. Just your data and CloudSaver AI!**

---

## 💬 Need Help?

- Use the **AI ChatBot** (💬 button bottom-right)
- Ask: "How do I import my billing data?"
- Check the **sample files** for proper format
- Review this guide for troubleshooting

---

**Happy Importing! 📤✨**
