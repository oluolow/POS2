// Cash Flow Calendar App - Enhanced with Smart CSV Import, Projections, and To-Do List
const MONTHLY_EXPENSES = {
    1: 2768, 2: 2768, 3: 2628, 4: 2568, 5: 1596, 6: 1596
};
const STARTING_BALANCE = 2500;

// Bank Format Registry
const BANK_FORMATS = {
    'natwest': {
        name: 'NatWest',
        dateFormat: 'DD MMM YYYY',
        columns: {
            date: ['date'],
            amount: ['value'],
            description: ['description'],
            balance: ['balance']
        },
        dateRegex: /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/
    },
    'monzo': {
        name: 'Monzo',
        dateFormat: 'DD/MM/YYYY',
        columns: {
            date: ['date'],
            description: ['name'],
            moneyIn: ['money in'],
            moneyOut: ['money out']
        }
    },
    'barclays': {
        name: 'Barclays',
        dateFormat: 'DD/MM/YYYY',
        columns: {
            date: ['date'],
            amount: ['amount'],
            description: ['memo']
        }
    }
};

const app = {
    currentMonth: { year: new Date().getFullYear(), month: new Date().getMonth() + 1 },
    actualData: {},
    recurringExpenses: [],
    importedTransactions: [],
    editingCell: null,
    editingExpense: null,
    bankFormatMappings: {}, // Store user's bank format choices
    projectionData: {
        income: 0,
        fuelPercentage: 10,
        customExpenses: []
    },
    todos: [],

    init() {
        this.loadData();
        this.loadBankFormatMappings();
        this.loadTodos();
        this.render();
        this.renderTodoSidebar();
        this.registerServiceWorker();
    },

    loadData() {
        const savedData = localStorage.getItem('cashflow_actual_data');
        this.actualData = savedData ? JSON.parse(savedData) : {};

        const savedExpenses = localStorage.getItem('cashflow_recurring_expenses');
        this.recurringExpenses = savedExpenses ? JSON.parse(savedExpenses) : [
            { id: '1', name: 'Rent', amount: 700, dayOfMonth: 15 },
            { id: '2', name: 'Tade Payment', amount: 1000, dayOfMonth: 1 }
        ];

        const savedTransactions = localStorage.getItem('cashflow_imported_transactions');
        this.importedTransactions = savedTransactions ? JSON.parse(savedTransactions) : [];

        const savedProjection = localStorage.getItem('cashflow_projection_data');
        this.projectionData = savedProjection ? JSON.parse(savedProjection) : {
            income: 0,
            fuelPercentage: 10,
            customExpenses: []
        };
    },

    saveData() {
        localStorage.setItem('cashflow_actual_data', JSON.stringify(this.actualData));
        localStorage.setItem('cashflow_recurring_expenses', JSON.stringify(this.recurringExpenses));
        localStorage.setItem('cashflow_imported_transactions', JSON.stringify(this.importedTransactions));
        localStorage.setItem('cashflow_projection_data', JSON.stringify(this.projectionData));
    },

    loadBankFormatMappings() {
        const saved = localStorage.getItem('cashflow_bank_format_mappings');
        this.bankFormatMappings = saved ? JSON.parse(saved) : {};
    },

    saveBankFormatMappings() {
        localStorage.setItem('cashflow_bank_format_mappings', JSON.stringify(this.bankFormatMappings));
    },

    loadTodos() {
        const saved = localStorage.getItem('cashflow_todos');
        this.todos = saved ? JSON.parse(saved) : [];
    },

    saveTodos() {
        localStorage.setItem('cashflow_todos', JSON.stringify(this.todos));
    },

    // ============ CSV IMPORT FUNCTIONS ============

    detectBankFormat(headers) {
        let bestMatch = null;
        let bestScore = 0;

        Object.entries(BANK_FORMATS).forEach(([bankKey, format]) => {
            let score = 0;
            const headerLower = headers.map(h => h.toLowerCase());

            // Check for date column
            if (format.columns.date.some(col => headerLower.includes(col))) score += 2;

            // Check for description column
            const descCols = format.columns.description || [];
            if (descCols.some(col => headerLower.includes(col))) score += 2;

            // Check for amount columns
            if (format.columns.moneyIn && headerLower.includes(format.columns.moneyIn[0])) score += 2;
            if (format.columns.moneyOut && headerLower.includes(format.columns.moneyOut[0])) score += 2;
            if (format.columns.amount && headerLower.includes(format.columns.amount[0])) score += 2;

            if (score > bestScore) {
                bestScore = score;
                bestMatch = bankKey;
            }
        });

        return { bank: bestMatch, score: bestScore };
    },

    showFieldMapperModal(headers, bankKey) {
        return new Promise((resolve) => {
            const format = BANK_FORMATS[bankKey] || BANK_FORMATS['monzo'];
            const headerLower = headers.map(h => h.toLowerCase());

            let html = `
                <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 10000;">
                    <div style="background: white; padding: 30px; border-radius: 10px; max-width: 500px; box-shadow: 0 10px 40px rgba(0,0,0,0.3);">
                        <h2 style="margin-top: 0; color: #333;">Map CSV Columns</h2>
                        <p style="color: #666; margin-bottom: 20px;">We detected a <strong>${format.name}</strong> CSV. Please confirm the column mappings:</p>
                        
                        <div style="margin-bottom: 20px;">
            `;

            // Date column selector
            html += `
                <div style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: bold; color: #333;">Date Column:</label>
                    <select id="dateCol" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                        <option value="">-- Select --</option>
            `;
            headers.forEach((h, i) => {
                const selected = format.columns.date.some(col => h.toLowerCase().includes(col)) ? 'selected' : '';
                html += `<option value="${i}" ${selected}>${h}</option>`;
            });
            html += `</select></div>`;

            // Description column selector
            html += `
                <div style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: bold; color: #333;">Description Column:</label>
                    <select id="descCol" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                        <option value="">-- Select --</option>
            `;
            headers.forEach((h, i) => {
                const selected = (format.columns.description || []).some(col => h.toLowerCase().includes(col)) ? 'selected' : '';
                html += `<option value="${i}" ${selected}>${h}</option>`;
            });
            html += `</select></div>`;

            // Amount column selector (or Money In/Out)
            if (format.columns.moneyIn) {
                html += `
                    <div style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; font-weight: bold; color: #333;">Money In Column:</label>
                        <select id="moneyInCol" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                            <option value="">-- Select --</option>
                `;
                headers.forEach((h, i) => {
                    const selected = h.toLowerCase() === 'money in' ? 'selected' : '';
                    html += `<option value="${i}" ${selected}>${h}</option>`;
                });
                html += `</select></div>`;

                html += `
                    <div style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; font-weight: bold; color: #333;">Money Out Column:</label>
                        <select id="moneyOutCol" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                            <option value="">-- Select --</option>
                `;
                headers.forEach((h, i) => {
                    const selected = h.toLowerCase() === 'money out' ? 'selected' : '';
                    html += `<option value="${i}" ${selected}>${h}</option>`;
                });
                html += `</select></div>`;
            } else {
                html += `
                    <div style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; font-weight: bold; color: #333;">Amount Column:</label>
                        <select id="amountCol" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                            <option value="">-- Select --</option>
                `;
                headers.forEach((h, i) => {
                    const selected = h.toLowerCase() === 'amount' ? 'selected' : '';
                    html += `<option value="${i}" ${selected}>${h}</option>`;
                });
                html += `</select></div>`;
            }

            html += `
                        </div>
                        <div style="margin-bottom: 15px;">
                            <label style="display: flex; align-items: center; cursor: pointer;">
                                <input type="checkbox" id="rememberFormat" style="margin-right: 8px;">
                                <span style="color: #666;">Remember this format for ${format.name}</span>
                            </label>
                        </div>
                        <div style="display: flex; gap: 10px; justify-content: flex-end;">
                            <button onclick="this.closest('div').parentElement.remove()" style="padding: 10px 20px; background: #e5e7eb; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">Cancel</button>
                            <button id="confirmMapBtn" style="padding: 10px 20px; background: #6366f1; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">Confirm</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', html);

            document.getElementById('confirmMapBtn').onclick = () => {
                const mapping = {
                    dateCol: parseInt(document.getElementById('dateCol').value),
                    descCol: parseInt(document.getElementById('descCol').value),
                    moneyInCol: document.getElementById('moneyInCol') ? parseInt(document.getElementById('moneyInCol').value) : -1,
                    moneyOutCol: document.getElementById('moneyOutCol') ? parseInt(document.getElementById('moneyOutCol').value) : -1,
                    amountCol: document.getElementById('amountCol') ? parseInt(document.getElementById('amountCol').value) : -1
                };

                if (document.getElementById('rememberFormat').checked) {
                    this.bankFormatMappings[bankKey] = mapping;
                    this.saveBankFormatMappings();
                }

                document.querySelector('[style*="position: fixed"]').remove();
                resolve(mapping);
            };
        });
    },

    createTransactionHash(date, amount, description) {
        return `${date}|${Math.abs(amount).toFixed(2)}|${description}`;
    },

    detectDuplicates(newTransactions) {
        const existingHashes = new Set(
            this.importedTransactions.map(t => this.createTransactionHash(t.date, t.amount, t.description))
        );

        const duplicates = [];
        const unique = [];

        newTransactions.forEach(t => {
            const hash = this.createTransactionHash(t.date, t.amount, t.description);
            if (existingHashes.has(hash)) {
                duplicates.push(t);
            } else {
                unique.push(t);
            }
        });

        return { unique, duplicates };
    },

    importCSV() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv';
        input.multiple = true;

        input.onchange = async (e) => {
            const files = Array.from(e.target.files);
            let totalNew = 0;
            let totalDuplicates = 0;

            for (const file of files) {
                const text = await file.text();
                const lines = text.split('\n');
                if (lines.length < 2) continue;

                const headers = this.parseCSVLine(lines[0]);
                const detection = this.detectBankFormat(headers);
                let bankKey = detection.bank || 'monzo';

                // Show field mapper
                let mapping = this.bankFormatMappings[bankKey];
                if (!mapping) {
                    mapping = await this.showFieldMapperModal(headers, bankKey);
                }

                // Parse CSV with mapping
                const newTransactions = this.parseCSVWithMapping(lines, headers, mapping);

                // Detect duplicates
                const { unique, duplicates } = this.detectDuplicates(newTransactions);

                totalNew += unique.length;
                totalDuplicates += duplicates.length;

                this.importedTransactions.push(...unique);
            }

            this.processImportedTransactions();
            this.saveData();
            this.render();

            let message = `✅ Import complete!\n${totalNew} new transactions added.`;
            if (totalDuplicates > 0) {
                message += `\n⚠️ ${totalDuplicates} duplicates skipped.`;
            }
            alert(message);
        };

        input.click();
    },

    parseCSVWithMapping(lines, headers, mapping) {
        const transactions = [];

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const cols = this.parseCSVLine(line);
            if (cols.length < 2) continue;

            const dateStr = cols[mapping.dateCol]?.trim();
            const description = cols[mapping.descCol]?.trim() || '';

            if (!dateStr) continue;

            const date = this.parseDate(dateStr);
            if (!date) continue;

            let amount = 0;

            if (mapping.moneyInCol >= 0 && mapping.moneyOutCol >= 0) {
                const moneyIn = cols[mapping.moneyInCol]?.trim();
                const moneyOut = cols[mapping.moneyOutCol]?.trim();

                if (moneyIn && moneyIn !== '') {
                    amount = parseFloat(moneyIn.replace(/[£$,]/g, ''));
                } else if (moneyOut && moneyOut !== '') {
                    amount = -parseFloat(moneyOut.replace(/[£$,]/g, ''));
                }
            } else if (mapping.amountCol >= 0) {
                const amountStr = cols[mapping.amountCol]?.trim();
                if (!amountStr) continue;
                amount = parseFloat(amountStr.replace(/[£$,]/g, ''));
            } else {
                continue;
            }

            if (isNaN(amount) || amount === 0) continue;

            transactions.push({
                date,
                description,
                amount,
                category: this.categorizeTransaction(description, amount)
            });
        }

        return transactions;
    },

    parseCSV(csvText, account) {
        const lines = csvText.split('\n');
        if (lines.length < 2) {
            alert('CSV file is empty or invalid');
            return;
        }

        const headers = this.parseCSVLine(lines[0]).map(h => h.toLowerCase().trim());

        // Find column indices (different banks have different formats)
        const dateIdx = headers.findIndex(h => h.includes('date') && !h.includes('local'));
        const descIdx = headers.findIndex(h => h.includes('name') || h.includes('description') || h.includes('merchant'));
        const amountIdx = headers.findIndex(h => h === 'amount');
        const moneyInIdx = headers.findIndex(h => h === 'money in');
        const moneyOutIdx = headers.findIndex(h => h === 'money out');
        const balanceIdx = headers.findIndex(h => h === 'balance');

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const cols = this.parseCSVLine(line);
            if (cols.length < 2) continue;

            const dateStr = cols[dateIdx]?.trim();
            const description = cols[descIdx]?.trim() || '';
            const balanceStr = cols[balanceIdx]?.trim();

            if (!dateStr) continue;

            // Parse date (handle various formats)
            const date = this.parseDate(dateStr);
            if (!date) continue;

            // Parse amount - handle both single amount column and money in/out columns
            let amount = 0;

            if (moneyInIdx >= 0 && moneyOutIdx >= 0) {
                // Monzo format: separate Money In and Money Out columns
                const moneyIn = cols[moneyInIdx]?.trim();
                const moneyOut = cols[moneyOutIdx]?.trim();

                if (moneyIn && moneyIn !== '') {
                    amount = parseFloat(moneyIn.replace(/[£$,]/g, ''));
                } else if (moneyOut && moneyOut !== '') {
                    amount = -parseFloat(moneyOut.replace(/[£$,]/g, ''));
                }
            } else if (amountIdx >= 0) {
                // Standard format: single amount column
                const amountStr = cols[amountIdx]?.trim();
                if (!amountStr) continue;
                amount = parseFloat(amountStr.replace(/[£$,]/g, ''));
            } else {
                continue;
            }

            if (isNaN(amount) || amount === 0) continue;

            const balance = balanceStr ? parseFloat(balanceStr.replace(/[£$,]/g, '')) : null;

            this.importedTransactions.push({
                date,
                description,
                amount,
                balance,
                account,
                category: this.categorizeTransaction(description, amount, account)
            });
        }
    },

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current);

        return result;
    },

    parseDate(dateStr) {
        // Try various date formats
        const formats = [
            // DD/MM/YYYY
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
            // YYYY-MM-DD
            /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
            // DD-MM-YYYY
            /^(\d{1,2})-(\d{1,2})-(\d{4})$/,
            // DD MMM YYYY (NatWest)
            /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/
        ];

        for (const format of formats) {
            const match = dateStr.match(format);
            if (match) {
                if (match[1].length === 4) {
                    // YYYY-MM-DD
                    return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
                } else if (match[2] && isNaN(match[2])) {
                    // DD MMM YYYY
                    const months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
                    const month = months[match[2].toLowerCase()];
                    return `${match[3]}-${String(month).padStart(2, '0')}-${String(match[1]).padStart(2, '0')}`;
                } else {
                    // DD/MM/YYYY or DD-MM-YYYY
                    return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
                }
            }
        }

        return null;
    },

    categorizeTransaction(description, amount, account) {
        const desc = description.toLowerCase();

        // Income categorization
        if (amount > 0) {
            if (desc.includes('uber') || account === 'monzo_business') {
                return 'uber';
            }
            if (desc.includes('bolt') || account === 'barclays') {
                return 'bolt';
            }
            if (desc.includes('minicab') || desc.includes('ridde') || account === 'natwest') {
                return 'other';
            }
            // Dad's transfers or Citywide
            if (desc.includes('citywide') || account === 'monzo_personal') {
                return 'other';
            }
            return 'other';
        }

        // Expense categorization
        if (amount < 0) {
            return 'expense';
        }

        return 'unknown';
    },

    processImportedTransactions() {
        // Group transactions by date and aggregate
        const dateMap = {};

        this.importedTransactions.forEach(trans => {
            if (!dateMap[trans.date]) {
                dateMap[trans.date] = {
                    uber: 0,
                    bolt: 0,
                    other: 0,
                    expenses: 0
                };
            }

            if (trans.category === 'uber') {
                dateMap[trans.date].uber += trans.amount;
            } else if (trans.category === 'bolt') {
                dateMap[trans.date].bolt += trans.amount;
            } else if (trans.category === 'other' && trans.amount > 0) {
                dateMap[trans.date].other += trans.amount;
            } else if (trans.category === 'expense') {
                dateMap[trans.date].expenses += Math.abs(trans.amount);
            }
        });

        // Merge with existing actualData
        Object.keys(dateMap).forEach(date => {
            if (!this.actualData[date]) {
                this.actualData[date] = { uber: 0, bolt: 0, other: 0, expenses: 0, notes: '' };
            }

            // Add imported amounts to existing data
            this.actualData[date].uber += dateMap[date].uber;
            this.actualData[date].bolt += dateMap[date].bolt;
            this.actualData[date].other += dateMap[date].other;
            this.actualData[date].expenses += dateMap[date].expenses;
        });
    },

    clearImportedData() {
        if (confirm('This will clear all imported transaction data. Manual entries will be preserved. Continue?')) {
            this.importedTransactions = [];
            this.saveData();
            alert('Imported data cleared. You can now re-import fresh CSVs.');
        }
    },

    // ============ PROJECTIONS FUNCTIONS ============

    detectRecurringExpenses() {
        const expensesByDesc = {};

        this.importedTransactions
            .filter(t => t.amount < 0)
            .forEach(t => {
                if (!expensesByDesc[t.description]) {
                    expensesByDesc[t.description] = [];
                }
                expensesByDesc[t.description].push(t);
            });

        const recurring = [];
        Object.entries(expensesByDesc).forEach(([desc, transactions]) => {
            if (transactions.length >= 2) {
                const avgAmount = transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0) / transactions.length;
                recurring.push({
                    description: desc,
                    avgAmount: avgAmount,
                    occurrences: transactions.length
                });
            }
        });

        return recurring;
    },

    calculateProjections() {
        const income = parseFloat(document.getElementById('projectionIncome')?.value) || 0;
        const fuelPercentage = parseFloat(document.getElementById('fuelPercentage')?.value) || 10;

        if (income <= 0) {
            alert('Please enter a valid income amount');
            return;
        }

        // Calculate expenses
        let totalExpenses = 0;

        // Add recurring expenses
        this.recurringExpenses.forEach(exp => {
            totalExpenses += exp.amount;
        });

        // Add fuel deduction
        const fuelCost = income * (fuelPercentage / 100);
        totalExpenses += fuelCost;

        // Add custom expenses
        this.projectionData.customExpenses.forEach(exp => {
            totalExpenses += exp.amount;
        });

        const netProfit = income - totalExpenses;
        const profitMargin = income > 0 ? (netProfit / income * 100).toFixed(2) : 0;

        // Calculate projections for different periods
        const today = new Date();
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        const daysRemaining = Math.ceil((endOfMonth - today) / (1000 * 60 * 60 * 24));

        const endOfQuarter = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3 + 3, 0);
        const daysToQuarterEnd = Math.ceil((endOfQuarter - today) / (1000 * 60 * 60 * 24));

        const endOfYear = new Date(today.getFullYear(), 11, 31);
        const daysToYearEnd = Math.ceil((endOfYear - today) / (1000 * 60 * 60 * 24));

        const projections = {
            income,
            totalExpenses,
            fuelCost,
            netProfit,
            profitMargin,
            monthEnd: {
                days: daysRemaining,
                projectedProfit: (netProfit / 30 * daysRemaining).toFixed(2)
            },
            quarterEnd: {
                days: daysToQuarterEnd,
                projectedProfit: (netProfit / 90 * daysToQuarterEnd).toFixed(2)
            },
            yearEnd: {
                days: daysToYearEnd,
                projectedProfit: (netProfit / 365 * daysToYearEnd).toFixed(2)
            }
        };

        this.renderProjections(projections);
    },

    renderProjections(projections) {
        let html = `
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin-top: 20px;">
                <h3 style="margin-top: 0; color: #333;">📊 Projection Results</h3>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                    <div style="background: white; padding: 15px; border-radius: 6px; border-left: 4px solid #6366f1;">
                        <div style="font-size: 12px; color: #666; margin-bottom: 5px;">Total Income</div>
                        <div style="font-size: 20px; font-weight: bold; color: #059669;">£${projections.income.toFixed(2)}</div>
                    </div>
                    
                    <div style="background: white; padding: 15px; border-radius: 6px; border-left: 4px solid #dc2626;">
                        <div style="font-size: 12px; color: #666; margin-bottom: 5px;">Total Expenses</div>
                        <div style="font-size: 20px; font-weight: bold; color: #dc2626;">£${projections.totalExpenses.toFixed(2)}</div>
                    </div>
                    
                    <div style="background: white; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b;">
                        <div style="font-size: 12px; color: #666; margin-bottom: 5px;">Fuel Deduction</div>
                        <div style="font-size: 20px; font-weight: bold; color: #f59e0b;">£${projections.fuelCost.toFixed(2)}</div>
                    </div>
                    
                    <div style="background: white; padding: 15px; border-radius: 6px; border-left: 4px solid #10b981;">
                        <div style="font-size: 12px; color: #666; margin-bottom: 5px;">Net Profit</div>
                        <div style="font-size: 20px; font-weight: bold; color: #10b981;">£${projections.netProfit.toFixed(2)}</div>
                    </div>
                </div>
                
                <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                    <div style="font-size: 12px; color: #666; margin-bottom: 5px;">Profit Margin</div>
                    <div style="font-size: 24px; font-weight: bold; color: #10b981;">${projections.profitMargin}%</div>
                </div>
                
                <h4 style="margin-top: 20px; margin-bottom: 10px; color: #333;">Forecasts</h4>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
                    <div style="background: white; padding: 12px; border-radius: 6px; border-top: 3px solid #6366f1;">
                        <div style="font-size: 11px; color: #666; margin-bottom: 5px;">End of Month</div>
                        <div style="font-size: 14px; font-weight: bold; color: #333;">£${projections.monthEnd.projectedProfit}</div>
                        <div style="font-size: 10px; color: #999; margin-top: 3px;">${projections.monthEnd.days} days</div>
                    </div>
                    
                    <div style="background: white; padding: 12px; border-radius: 6px; border-top: 3px solid #10b981;">
                        <div style="font-size: 11px; color: #666; margin-bottom: 5px;">End of Quarter</div>
                        <div style="font-size: 14px; font-weight: bold; color: #333;">£${projections.quarterEnd.projectedProfit}</div>
                        <div style="font-size: 10px; color: #999; margin-top: 3px;">${projections.quarterEnd.days} days</div>
                    </div>
                    
                    <div style="background: white; padding: 12px; border-radius: 6px; border-top: 3px solid #f59e0b;">
                        <div style="font-size: 11px; color: #666; margin-bottom: 5px;">End of Year</div>
                        <div style="font-size: 14px; font-weight: bold; color: #333;">£${projections.yearEnd.projectedProfit}</div>
                        <div style="font-size: 10px; color: #999; margin-top: 3px;">${projections.yearEnd.days} days</div>
                    </div>
                </div>
            </div>
        `;

        const projectionDiv = document.getElementById('projections-results');
        if (projectionDiv) {
            projectionDiv.innerHTML = html;
        }
    },

    // ============ TO-DO LIST FUNCTIONS ============

    addTodo() {
        const input = document.getElementById('todoInput');
        if (!input || !input.value.trim()) return;

        this.todos.push({
            id: Date.now(),
            text: input.value.trim(),
            completed: false,
            createdAt: new Date().toISOString()
        });

        this.saveTodos();
        input.value = '';
        this.renderTodoSidebar();
    },

    toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveTodos();
            this.renderTodoSidebar();
        }
    },

    deleteTodo(id) {
        this.todos = this.todos.filter(t => t.id !== id);
        this.saveTodos();
        this.renderTodoSidebar();
    },

    renderTodoSidebar() {
        let html = `
            <div style="position: fixed; right: 0; top: 0; bottom: 0; width: 320px; background: white; border-left: 1px solid #e5e7eb; box-shadow: -2px 0 8px rgba(0,0,0,0.1); display: flex; flex-direction: column; z-index: 1000; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                <div style="padding: 20px; border-bottom: 1px solid #e5e7eb; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                    <h3 style="margin: 0; color: white; font-size: 16px;">📋 To-Do List</h3>
                </div>
                
                <div style="flex: 1; overflow-y: auto; padding: 15px;">
        `;

        if (this.todos.length === 0) {
            html += `<div style="text-align: center; color: #999; padding: 20px;">No tasks yet</div>`;
        } else {
            this.todos.forEach(todo => {
                html += `
                    <div style="display: flex; align-items: center; gap: 10px; padding: 10px; background: ${todo.completed ? '#f3f4f6' : '#fff'}; border-radius: 6px; margin-bottom: 8px; border-left: 3px solid ${todo.completed ? '#d1d5db' : '#6366f1'};">
                        <input type="checkbox" ${todo.completed ? 'checked' : ''} onchange="app.toggleTodo(${todo.id})" style="cursor: pointer; width: 18px; height: 18px;">
                        <span style="flex: 1; ${todo.completed ? 'text-decoration: line-through; color: #999;' : 'color: #333;'} font-size: 14px;">${todo.text}</span>
                        <button onclick="app.deleteTodo(${todo.id})" style="background: none; border: none; color: #dc2626; cursor: pointer; font-size: 16px; padding: 0; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">×</button>
                    </div>
                `;
            });
        }

        html += `
                </div>
                
                <div style="padding: 15px; border-top: 1px solid #e5e7eb; display: flex; gap: 8px;">
                    <input type="text" id="todoInput" placeholder="Add a task..." style="flex: 1; padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 4px; font-size: 14px;" onkeypress="if(event.key==='Enter') app.addTodo()">
                    <button onclick="app.addTodo()" style="padding: 8px 12px; background: #6366f1; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">+</button>
                </div>
            </div>
        `;

        const existingSidebar = document.getElementById('todoSidebar');
        if (existingSidebar) {
            existingSidebar.remove();
        }

        const sidebar = document.createElement('div');
        sidebar.id = 'todoSidebar';
        sidebar.innerHTML = html;
        document.body.appendChild(sidebar);

        // Adjust main content to account for sidebar
        const mainContent = document.querySelector('main') || document.querySelector('body > *:first-child');
        if (mainContent && mainContent.style) {
            mainContent.style.marginRight = '320px';
        }
    },

    // ============ CORE FUNCTIONS ============

    generateCalendar() {
        const days = [];
        const { year, month } = this.currentMonth;
        const daysInMonth = new Date(year, month, 0).getDate();
        const monthlyExpense = MONTHLY_EXPENSES[month] || 0;
        const dailyPlannedExpense = monthlyExpense / daysInMonth;

        let runningPlannedBalance = STARTING_BALANCE;
        let runningActualBalance = STARTING_BALANCE;

        // Calculate previous months
        if (month > 1 || year > 2026) {
            for (let y = 2026; y <= year; y++) {
                const startMonth = y === 2026 ? 1 : 1;
                const endMonth = y === year ? month - 1 : 12;

                for (let m = startMonth; m <= endMonth; m++) {
                    const prevDaysInMonth = new Date(y, m, 0).getDate();
                    const prevMonthlyExpense = MONTHLY_EXPENSES[m] || 0;
                    const prevDailyPlannedExpense = prevMonthlyExpense / prevDaysInMonth;

                    for (let d = 1; d <= prevDaysInMonth; d++) {
                        const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                        const dayOfWeek = new Date(y, m - 1, d).getDay();
                        const plannedIncome = dayOfWeek === 0 ? 0 : 250;

                        runningPlannedBalance += (plannedIncome - prevDailyPlannedExpense);

                        const actual = this.actualData[date] || { uber: 0, bolt: 0, other: 0, expenses: 0 };
                        const totalIncome = (actual.uber || 0) + (actual.bolt || 0) + (actual.other || 0);
                        runningActualBalance += (totalIncome - (actual.expenses || 0));
                    }
                }
            }
        }

        // Generate current month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dateObj = new Date(year, month - 1, day);
            const dayOfWeek = dateObj.getDay();
            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

            const plannedIncome = dayOfWeek === 0 ? 0 : 250;
            const actual = this.actualData[date] || { uber: 0, bolt: 0, other: 0, expenses: 0, notes: '' };
            const totalIncome = (actual.uber || 0) + (actual.bolt || 0) + (actual.other || 0);

            runningPlannedBalance += (plannedIncome - dailyPlannedExpense);
            runningActualBalance += (totalIncome - (actual.expenses || 0));

            days.push({
                date,
                day: dayName,
                plannedIncome,
                actualIncome: totalIncome,
                uber: actual.uber || 0,
                bolt: actual.bolt || 0,
                other: actual.other || 0,
                plannedExpenses: dailyPlannedExpense,
                actualExpenses: actual.expenses || 0,
                plannedBalance: runningPlannedBalance,
                actualBalance: runningActualBalance,
                variance: runningActualBalance - runningPlannedBalance,
                notes: actual.notes || ''
            });
        }

        return days;
    },

    calculateSummary(calendar) {
        const totalPlannedIncome = calendar.reduce((sum, day) => sum + day.plannedIncome, 0);
        const totalActualIncome = calendar.reduce((sum, day) => sum + day.actualIncome, 0);
        const totalPlannedExpenses = calendar.reduce((sum, day) => sum + day.plannedExpenses, 0);
        const totalActualExpenses = calendar.reduce((sum, day) => sum + day.actualExpenses, 0);

        return {
            plannedIncome: totalPlannedIncome,
            actualIncome: totalActualIncome,
            plannedExpenses: totalPlannedExpenses,
            actualExpenses: totalActualExpenses,
            plannedNet: totalPlannedIncome - totalPlannedExpenses,
            actualNet: totalActualIncome - totalActualExpenses,
            variance: (totalActualIncome - totalActualExpenses) - (totalPlannedIncome - totalPlannedExpenses)
        };
    },

    calculateForecast(calendar, summary) {
        const today = new Date().toISOString().split('T')[0];
        const todayIndex = calendar.findIndex(day => day.date === today);

        if (todayIndex === -1) return null;

        const pastDays = calendar.slice(0, todayIndex + 1);
        const daysWorked = pastDays.filter(day => day.actualIncome > 0).length;
        const totalEarned = pastDays.reduce((sum, day) => sum + day.actualIncome, 0);
        const avgDailyIncome = daysWorked > 0 ? totalEarned / daysWorked : 0;

        const remainingDays = calendar.slice(todayIndex + 1);
        const remainingWorkDays = remainingDays.filter(day => day.plannedIncome > 0).length;
        const remainingExpenses = remainingDays.reduce((sum, day) => sum + day.plannedExpenses, 0);

        const projectedIncome = totalEarned + (avgDailyIncome * remainingWorkDays);
        const projectedExpenses = summary.actualExpenses + remainingExpenses;
        const todayData = calendar[todayIndex];
        const projectedBalance = (todayData?.actualBalance || 0) + (avgDailyIncome * remainingWorkDays) - remainingExpenses;

        const targetMonthlyIncome = summary.plannedIncome;
        const remainingTarget = targetMonthlyIncome - totalEarned;
        const requiredDailyIncome = remainingWorkDays > 0 ? remainingTarget / remainingWorkDays : 0;

        const currentBalance = todayData?.actualBalance || 0;
        const monthlyExpenses = MONTHLY_EXPENSES[this.currentMonth.month] || 0;
        const safetyBuffer = 500;
        const targetEndBalance = STARTING_BALANCE;
        const neededIncome = (targetEndBalance + monthlyExpenses + safetyBuffer) - currentBalance;
        const maxRestDays = Math.max(0, remainingWorkDays - Math.ceil(neededIncome / 250));

        return {
            daysWorked,
            avgDailyIncome,
            remainingWorkDays,
            projectedBalance,
            projectedIncome,
            remainingTarget,
            requiredDailyIncome,
            maxRestDays,
            onTrack: avgDailyIncome >= 250
        };
    },

    render() {
        const calendar = this.generateCalendar();
        const summary = this.calculateSummary(calendar);
        const forecast = this.calculateForecast(calendar, summary);

        // Update month display
        const monthName = new Date(this.currentMonth.year, this.currentMonth.month - 1)
            .toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const monthDisplay = document.getElementById('current-month');
        if (monthDisplay) monthDisplay.textContent = monthName;

        // Render summary
        this.renderSummary(summary);

        // Render recurring expenses
        this.renderRecurringExpenses();

        // Render forecast
        this.renderForecast(forecast);

        // Render import status
        this.renderImportStatus();

        // Render calendar table
        this.renderCalendar(calendar);
    },

    renderSummary(summary) {
        const html = `
            <div class="stat-row">
                <span class="stat-label">Planned Income</span>
                <span class="stat-value">£${summary.plannedIncome.toFixed(2)}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Actual Income</span>
                <span class="stat-value positive">£${summary.actualIncome.toFixed(2)}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Planned Expenses</span>
                <span class="stat-value">£${summary.plannedExpenses.toFixed(2)}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Actual Expenses</span>
                <span class="stat-value negative">£${summary.actualExpenses.toFixed(2)}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Net Position</span>
                <span class="stat-value ${summary.actualNet >= 0 ? 'positive' : 'negative'}">
                    £${summary.actualNet.toFixed(2)}
                </span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Variance vs Plan</span>
                <span class="stat-value ${summary.variance >= 0 ? 'positive' : 'negative'}">
                    ${summary.variance >= 0 ? '+' : ''}£${summary.variance.toFixed(2)}
                </span>
            </div>
        `;
        const summaryDiv = document.getElementById('summary');
        if (summaryDiv) summaryDiv.innerHTML = html;
    },

    renderImportStatus() {
        const statusDiv = document.getElementById('import-status');
        if (!statusDiv) return;

        if (this.importedTransactions.length === 0) {
            statusDiv.innerHTML = '';
            return;
        }

        const transactionCount = this.importedTransactions.length;
        const dateRange = this.getImportDateRange();

        statusDiv.innerHTML = `
            <div class="import-info">
                <strong>✅ Bank Data Imported</strong>
                ${transactionCount} transactions loaded (${dateRange})
                <button class="btn btn-secondary" style="margin-top: 8px; font-size: 12px;" onclick="app.clearImportedData()">Clear Imported Data</button>
            </div>
        `;
    },

    getImportDateRange() {
        if (this.importedTransactions.length === 0) return '';

        const dates = this.importedTransactions.map(t => t.date).sort();
        const firstDate = new Date(dates[0]).toLocaleDateString('en-GB');
        const lastDate = new Date(dates[dates.length - 1]).toLocaleDateString('en-GB');

        return firstDate === lastDate ? firstDate : `${firstDate} - ${lastDate}`;
    },

    renderRecurringExpenses() {
        const totalMonthly = this.recurringExpenses.reduce((sum, exp) => sum + exp.amount, 0);

        let html = '<div class="expense-list">';

        this.recurringExpenses.forEach(expense => {
            html += `
                <div class="expense-item">
                    <div class="expense-field" onclick="app.editExpenseField('${expense.id}', 'name')">
                        ${expense.name}
                    </div>
                    <div class="expense-field" onclick="app.editExpenseField('${expense.id}', 'dayOfMonth')">
                        Day ${expense.dayOfMonth}
                    </div>
                    <div class="expense-field negative" onclick="app.editExpenseField('${expense.id}', 'amount')">
                        £${expense.amount}
                    </div>
                    <button class="btn-delete" onclick="app.deleteExpense('${expense.id}')">Delete</button>
                </div>
            `;
        });

        html += `</div>
            <div class="stat-row" style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
                <span class="stat-label">Total Monthly</span>
                <span class="stat-value negative">£${totalMonthly}</span>
            </div>
            <button class="btn btn-primary" style="width: 100%; margin-top: 12px;" onclick="app.showAddExpenseForm()">
                + Add Expense
            </button>
        `;

        const expensesDiv = document.getElementById('recurring-expenses');
        if (expensesDiv) expensesDiv.innerHTML = html;
    },

    renderForecast(forecast) {
        const forecastDiv = document.getElementById('forecast');
        if (!forecastDiv) return;

        if (!forecast) {
            forecastDiv.innerHTML = '<p style="opacity: 0.9;">Forecast available for current month only</p>';
            return;
        }

        const html = `
            <div class="stat-row">
                <span class="stat-label">Days Worked</span>
                <span class="stat-value">${forecast.daysWorked} days</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Average Daily Income</span>
                <span class="stat-value">£${forecast.avgDailyIncome.toFixed(2)}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">On Track?</span>
                <span class="stat-value">${forecast.onTrack ? '✅ Yes' : '⚠️ Below Target'}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Remaining Work Days</span>
                <span class="stat-value">${forecast.remainingWorkDays} days</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Required Daily Income</span>
                <span class="stat-value">£${forecast.requiredDailyIncome.toFixed(2)}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Projected Month-End</span>
                <span class="stat-value">£${forecast.projectedBalance.toFixed(2)}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Max Rest Days</span>
                <span class="stat-value">${forecast.maxRestDays} days</span>
            </div>
        `;
        forecastDiv.innerHTML = html;
    },

    renderCalendar(calendar) {
        const today = new Date().toISOString().split('T')[0];
        const tbody = document.getElementById('calendar-body');
        if (!tbody) return;

        let html = '';
        calendar.forEach(day => {
            const isPastOrToday = day.date <= today;
            const rowClass = day.date === today ? 'style="background: #fef3c7;"' : '';

            html += `<tr ${rowClass}>
                <td>${day.date}</td>
                <td>${day.day}</td>
                <td>${this.renderEditableCell(day.date, 'uber', day.uber, isPastOrToday, 'income')}</td>
                <td>${this.renderEditableCell(day.date, 'bolt', day.bolt, isPastOrToday, 'income')}</td>
                <td>${this.renderEditableCell(day.date, 'other', day.other, isPastOrToday, 'income')}</td>
                <td class="positive">£${day.actualIncome.toFixed(2)}</td>
                <td>${this.renderEditableCell(day.date, 'expenses', day.actualExpenses, isPastOrToday, 'expense')}</td>
                <td>£${day.actualBalance.toFixed(2)}</td>
                <td class="${day.variance >= 0 ? 'positive' : 'negative'}">
                    ${day.variance >= 0 ? '+' : ''}£${day.variance.toFixed(2)}
                </td>
                <td>${this.renderEditableCell(day.date, 'notes', day.notes, isPastOrToday, 'notes')}</td>
            </tr>`;
        });

        tbody.innerHTML = html;
    },

    renderEditableCell(date, field, value, editable, type) {
        if (!editable) {
            return type === 'notes' ? (value || '-') : `£${value.toFixed(2)}`;
        }

        const cellClass = type === 'income' ? 'editable editable-income' :
            type === 'expense' ? 'editable editable-expense' : 'editable';
        const displayValue = type === 'notes' ? (value || 'Click to add...') : `£${value.toFixed(2)}`;

        return `<span class="${cellClass}" onclick="app.startEdit('${date}', '${field}')">${displayValue}</span>`;
    },

    startEdit(date, field) {
        const actual = this.actualData[date] || { uber: 0, bolt: 0, other: 0, expenses: 0, notes: '' };
        const value = actual[field] || (field === 'notes' ? '' : 0);

        const inputType = field === 'notes' ? 'text' : 'number';
        const inputValue = field === 'notes' ? value : value;

        const input = document.createElement('input');
        input.type = inputType;
        input.value = inputValue;
        input.className = 'edit-input';
        input.style.width = field === 'notes' ? '150px' : '80px';

        input.onblur = () => this.saveEdit(date, field, input.value);
        input.onkeydown = (e) => {
            if (e.key === 'Enter') this.saveEdit(date, field, input.value);
        };

        event.target.replaceWith(input);
        input.focus();
        input.select();
    },

    saveEdit(date, field, value) {
        if (!this.actualData[date]) {
            this.actualData[date] = { uber: 0, bolt: 0, other: 0, expenses: 0, notes: '' };
        }

        if (field === 'notes') {
            this.actualData[date][field] = value;
        } else {
            this.actualData[date][field] = parseFloat(value) || 0;
        }

        this.saveData();
        this.render();
    },

    editExpenseField(id, field) {
        const expense = this.recurringExpenses.find(e => e.id === id);
        if (!expense) return;

        const value = prompt(`Edit ${field}:`, expense[field]);
        if (value === null) return;

        if (field === 'name') {
            expense.name = value;
        } else if (field === 'amount') {
            expense.amount = parseFloat(value) || 0;
        } else if (field === 'dayOfMonth') {
            const day = parseInt(value);
            if (day >= 1 && day <= 31) {
                expense.dayOfMonth = day;
            }
        }

        this.saveData();
        this.render();
    },

    deleteExpense(id) {
        if (confirm('Delete this recurring expense?')) {
            this.recurringExpenses = this.recurringExpenses.filter(e => e.id !== id);
            this.saveData();
            this.render();
        }
    },

    showAddExpenseForm() {
        const name = prompt('Expense name:');
        if (!name) return;

        const amount = parseFloat(prompt('Amount (£):'));
        if (!amount || amount <= 0) return;

        const dayOfMonth = parseInt(prompt('Day of month (1-31):'));
        if (!dayOfMonth || dayOfMonth < 1 || dayOfMonth > 31) return;

        this.recurringExpenses.push({
            id: Date.now().toString(),
            name,
            amount,
            dayOfMonth
        });

        this.saveData();
        this.render();
    },

    previousMonth() {
        if (this.currentMonth.month === 1) {
            this.currentMonth = { year: this.currentMonth.year - 1, month: 12 };
        } else {
            this.currentMonth.month--;
        }
        this.render();
    },

    nextMonth() {
        if (this.currentMonth.month === 12) {
            this.currentMonth = { year: this.currentMonth.year + 1, month: 1 };
        } else {
            this.currentMonth.month++;
        }
        this.render();
    },

    exportCSV() {
        const calendar = this.generateCalendar();
        const summary = this.calculateSummary(calendar);
        const forecast = this.calculateForecast(calendar, summary);

        let csv = 'Date,Day,Uber,Bolt,Other,Total Income,Expenses,Balance,Variance,Notes\n';

        calendar.forEach(day => {
            csv += `${day.date},${day.day},${day.uber.toFixed(2)},${day.bolt.toFixed(2)},${day.other.toFixed(2)},${day.actualIncome.toFixed(2)},${day.actualExpenses.toFixed(2)},${day.actualBalance.toFixed(2)},${day.variance.toFixed(2)},"${day.notes.replace(/"/g, '""')}"\n`;
        });

        csv += '\n--- Monthly Summary ---\n';
        csv += `Total Actual Income,${summary.actualIncome.toFixed(2)}\n`;
        csv += `Total Actual Expenses,${summary.actualExpenses.toFixed(2)}\n`;
        csv += `Net Position,${summary.actualNet.toFixed(2)}\n`;

        if (forecast) {
            csv += '\n--- Forecasting ---\n';
            csv += `Days Worked,${forecast.daysWorked}\n`;
            csv += `Average Daily Income,${forecast.avgDailyIncome.toFixed(2)}\n`;
            csv += `Projected Balance,${forecast.projectedBalance.toFixed(2)}\n`;
            csv += `Required Daily Income,${forecast.requiredDailyIncome.toFixed(2)}\n`;
            csv += `Max Rest Days,${forecast.maxRestDays}\n`;
        }

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cashflow_${this.currentMonth.year}_${String(this.currentMonth.month).padStart(2, '0')}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    },

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('sw.js')
                .then(() => console.log('Service Worker registered'))
                .catch(err => console.log('Service Worker registration failed:', err));
        }
    }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}

// Backup + Seed Data utilities
app.exportBackup = function() {
    try {
        const payload = {
            version: 1,
            exportedAt: new Date().toISOString(),
            actualData: this.actualData || {},
            recurringExpenses: this.recurringExpenses || [],
            importedTransactions: this.importedTransactions || [],
            currentMonth: this.currentMonth || null
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dt = new Date();
        const fname = 'cashflow_backup_' + dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0') + '.json';
        a.href = url;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        alert('Backup exported');
    } catch (e) {
        console.error(e);
        alert('Backup export failed');
    }
};

app.importBackup = function(file) {
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const parsed = JSON.parse(reader.result);
            if (!parsed || typeof parsed !== 'object') throw new Error('Invalid file');
            if (!parsed.actualData || !parsed.recurringExpenses) throw new Error('Missing keys');
            this.actualData = parsed.actualData || {};
            this.recurringExpenses = parsed.recurringExpenses || [];
            this.importedTransactions = parsed.importedTransactions || [];
            if (parsed.currentMonth) this.currentMonth = parsed.currentMonth;
            this.saveData();
            this.render();
            alert('Backup imported');
        } catch (e) {
            console.error(e);
            alert('Backup import failed');
        }
    };
    reader.readAsText(file);
};

app.loadSeedData = async function() {
    try {
        const resp = await fetch('seed.json', { cache: 'no-store' });
        if (!resp.ok) {
            alert('No seed.json found on host');
            return;
        }
        const parsed = await resp.json();
        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid seed');
        if (!this.importedTransactions || this.importedTransactions.length === 0) this.importedTransactions = parsed.importedTransactions || [];
        if (!this.recurringExpenses || this.recurringExpenses.length === 0) this.recurringExpenses = parsed.recurringExpenses || this.recurringExpenses;
        if (!this.actualData || Object.keys(this.actualData).length === 0) this.actualData = parsed.actualData || {};
        if (parsed.currentMonth) this.currentMonth = parsed.currentMonth;
        this.saveData();
        this.render();
        alert('Loaded data');
    } catch (e) {
        console.error(e);
        alert('Load data failed');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const exportBtn = document.getElementById('exportBackupBtn');
    const importBtn = document.getElementById('importBackupBtn');
    const importFile = document.getElementById('importBackupFile');
    const loadSeedBtn = document.getElementById('loadSeedBtn');

    if (exportBtn) exportBtn.addEventListener('click', () => app.exportBackup());
    if (importBtn && importFile) {
        importBtn.addEventListener('click', () => importFile.click());
        importFile.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) app.importBackup(e.target.files[0]);
        });
    }
    if (loadSeedBtn) loadSeedBtn.addEventListener('click', () => app.loadSeedData());
});
