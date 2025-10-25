// Market OI Analysis Dashboard with Debug
class MarketOIAnalysis {
    constructor() {
        this.data = {};
        this.dates = ['14040726', '14040727', '14040728', '14040729', '14040730'];
        this.chart = null;
        this.debugLog = [];
    }

    log(message) {
        console.log(message);
        this.debugLog.push(message);
        const debugElement = document.getElementById('debugInfo');
        if (debugElement) {
            debugElement.textContent = this.debugLog.join('\n');
        }
    }

    async init() {
        try {
            this.log('🚀 شروع بارگذاری داده‌ها...');
            await this.loadAllData();
            this.log('✅ داده‌ها بارگذاری شد');
            
            this.calculateMarketOI();
            this.log('✅ محاسبات OI انجام شد');
            
            this.renderChart();
            this.log('✅ نمودار رسم شد');
            
            this.updateStats();
            this.log('✅ آمار به‌روزرسانی شد');
        } catch (error) {
            this.log(`❌ خطا: ${error.message}`);
            console.error(error);
        }
    }

    async loadAllData() {
        for (const date of this.dates) {
            try {
                const response = await fetch(`processed_data_${date}.json`);
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const jsonData = await response.json();
                this.data[date] = jsonData;
                this.log(`📁 ${date}: ${jsonData.length} نماد بارگذاری شد`);
            } catch (error) {
                this.log(`❌ خطا در بارگذاری ${date}: ${error.message}`);
            }
        }
    }

    calculateMarketOI() {
        this.marketOI = {};
        
        for (const date of this.dates) {
            if (!this.data[date]) {
                this.log(`⚠️ داده‌ای برای ${date} یافت نشد`);
                continue;
            }
            
            let totalBuyOI = 0;
            let totalSellOI = 0;
            let totalWeight = 0;
            let validSymbols = 0;
            
            // فیلتر با شرط 60% حجم ماهانه
            const filteredData = this.data[date].filter(item => {
                const threshold = 0.6 * item.monthly_volume;
                return item.volume_7days >= threshold;
            });
            
            this.log(`📊 ${date}: ${filteredData.length} از ${this.data[date].length} نماد فیلتر شد`);
            
            filteredData.forEach(item => {
                const weight = item.volume_7days;
                
                // محاسبه OI خرید
                let buyOI = 0;
                if (item.buy_ratio < 1) {
                    buyOI = (1 - item.buy_ratio) * 100;
                } else {
                    buyOI = -(item.buy_ratio - 1) * 100;
                }
                
                // محاسبه OI فروش
                let sellOI = 0;
                if (item.sell_ratio > 1) {
                    sellOI = (item.sell_ratio - 1) * 100;
                } else {
                    sellOI = -(1 - item.sell_ratio) * 100;
                }
                
                totalBuyOI += buyOI * weight;
                totalSellOI += sellOI * weight;
                totalWeight += weight;
                validSymbols++;
            });
            
            // میانگین وزنی
            if (totalWeight > 0) {
                this.marketOI[date] = {
                    buyOI: totalBuyOI / totalWeight,
                    sellOI: totalSellOI / totalWeight,
                    netOI: (totalBuyOI + totalSellOI) / totalWeight,
                    symbolCount: validSymbols,
                    totalVolume: totalWeight
                };
                
                this.log(`💰 ${date}: Buy=${this.marketOI[date].buyOI.toFixed(2)}, Sell=${this.marketOI[date].sellOI.toFixed(2)}, Net=${this.marketOI[date].netOI.toFixed(2)}`);
            }
        }
    }

    renderChart() {
        const canvas = document.getElementById('oiChart');
        if (!canvas) {
            this.log('❌ Canvas element یافت نشد!');
            return;
        }

        const ctx = canvas.getContext('2d');
        
        const labels = this.dates.map(d => this.formatDate(d));
        const buyData = this.dates.map(d => this.marketOI[d]?.buyOI || 0);
        const sellData = this.dates.map(d => this.marketOI[d]?.sellOI || 0);
        const netData = this.dates.map(d => this.marketOI[d]?.netOI || 0);
        
        // محاسبه moving average
        const trendData = this.calculateMovingAverage(netData, 2);
        
        try {
            this.chart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'OI خرید',
                            data: buyData,
                            backgroundColor: 'rgba(34, 197, 94, 0.7)',
                            borderColor: 'rgba(34, 197, 94, 1)',
                            borderWidth: 2,
                            borderRadius: 8,
                            barThickness: 40
                        },
                        {
                            label: 'OI فروش',
                            data: sellData,
                            backgroundColor: 'rgba(239, 68, 68, 0.7)',
                            borderColor: 'rgba(239, 68, 68, 1)',
                            borderWidth: 2,
                            borderRadius: 8,
                            barThickness: 40
                        },
                        {
                            label: 'خالص OI',
                            data: netData,
                            type: 'line',
                            borderColor: 'rgba(251, 191, 36, 1)',
                            backgroundColor: 'rgba(251, 191, 36, 0.1)',
                            borderWidth: 3,
                            pointRadius: 6,
                            pointBackgroundColor: 'rgba(251, 191, 36, 1)',
                            tension: 0.2
                        },
                        {
                            label: 'خط روند',
                            data: trendData,
                            type: 'line',
                            borderColor: 'rgba(156, 163, 175, 0.8)',
                            borderWidth: 2,
                            borderDash: [5, 5],
                            pointRadius: 0,
                            tension: 0.3,
                            fill: false
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top',
                            labels: {
                                font: { size: 14 },
                                padding: 15,
                                usePointStyle: true
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(0,0,0,0.8)',
                            padding: 12,
                            displayColors: true
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: 'rgba(107, 114, 128, 0.1)' },
                            ticks: { 
                                font: { size: 12 },
                                color: '#6B7280'
                            }
                        },
                        y: {
                            grid: { color: 'rgba(107, 114, 128, 0.1)' },
                            ticks: { 
                                font: { size: 12 },
                                color: '#6B7280'
                            }
                        }
                    }
                }
            });
            this.log('📈 Chart.js نمودار را رسم کرد');
        } catch (error) {
            this.log(`❌ خطا در رسم نمودار: ${error.message}`);
        }
    }

    calculateMovingAverage(data, period) {
        const result = [];
        for (let i = 0; i < data.length; i++) {
            if (i < period - 1) {
                result.push(null);
            } else {
                let sum = 0;
                for (let j = 0; j < period; j++) {
                    sum += data[i - j];
                }
                result.push(sum / period);
            }
        }
        return result;
    }

    updateStats() {
        const lastDate = this.dates[this.dates.length - 1];
        const firstDate = this.dates[0];
        const lastOI = this.marketOI[lastDate];
        const firstOI = this.marketOI[firstDate];
        
        if (lastOI && firstOI) {
            // آمار OI خرید
            document.getElementById('buyOI').textContent = lastOI.buyOI.toFixed(2);
            const buyChange = ((lastOI.buyOI - firstOI.buyOI) / Math.abs(firstOI.buyOI) * 100);
            document.getElementById('buyChange').textContent = 
                `${buyChange > 0 ? '▲' : '▼'} ${Math.abs(buyChange).toFixed(1)}%`;
            document.getElementById('buyChange').className = 
                buyChange > 0 ? 'positive' : 'negative';
            
            // آمار OI فروش
            document.getElementById('sellOI').textContent = lastOI.sellOI.toFixed(2);
            const sellChange = ((lastOI.sellOI - firstOI.sellOI) / Math.abs(firstOI.sellOI) * 100);
            document.getElementById('sellChange').textContent = 
                `${sellChange > 0 ? '▲' : '▼'} ${Math.abs(sellChange).toFixed(1)}%`;
            document.getElementById('sellChange').className = 
                sellChange > 0 ? 'positive' : 'negative';
            
            // آمار خالص OI
            document.getElementById('netOI').textContent = lastOI.netOI.toFixed(2);
            const netChange = lastOI.netOI - firstOI.netOI;
            document.getElementById('netChange').textContent = 
                `${netChange > 0 ? '▲' : '▼'} ${Math.abs(netChange).toFixed(2)}`;
            document.getElementById('netChange').className = 
                netChange > 0 ? 'positive' : 'negative';
            
            // روند کلی
            const trend = netChange > 0 ? 'صعودی 📈' : 'نزولی 📉';
            document.getElementById('trend').textContent = trend;
            document.getElementById('trend').className = netChange > 0 ? 'positive' : 'negative';
        }
    }

    formatDate(dateStr) {
        const year = dateStr.substring(0, 4);
        const month = dateStr.substring(4, 6);
        const day = dateStr.substring(6, 8);
        return `${year}/${month}/${day}`;
    }
}

// شروع برنامه
document.addEventListener('DOMContentLoaded', () => {
    console.log('App.js Loaded ✅');
    const analysis = new MarketOIAnalysis();
    analysis.init();
});
