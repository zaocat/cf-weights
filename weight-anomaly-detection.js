/**
 * Weight Anomaly Detection for Purrfit
 * 
 * Detects unusual weight changes that may indicate disease:
 * - Sudden weight drops (>10% in 2 weeks = emergency flag)
 * - Rapid weight gain (unusual pattern)
 * - Unusual trends (disease progression)
 * 
 * Helps cat owners catch health issues early.
 */

class WeightAnomalyDetector {
  /**
   * Detect anomalies in weight history
   * @param {Array} weights - Array of {date, weight} objects
   * @returns {Object} Anomaly detection results
   */
  static detect(weights) {
    if (!weights || weights.length < 2) {
      return { hasAnomalies: false, alerts: [] };
    }

    const alerts = [];
    const sortedWeights = [...weights].sort((a, b) => 
      new Date(a.date) - new Date(b.date)
    );

    // Check for sudden drops (>10% in 2 weeks)
    for (let i = 1; i < sortedWeights.length; i++) {
      const prev = sortedWeights[i - 1];
      const curr = sortedWeights[i];
      
      const dateDiff = this.daysBetween(prev.date, curr.date);
      const percentChange = ((curr.weight - prev.weight) / prev.weight) * 100;

      // Flag: >10% drop in 2 weeks (potential disease)
      if (percentChange < -10 && dateDiff <= 14) {
        alerts.push({
          type: 'RAPID_WEIGHT_LOSS',
          severity: 'HIGH',
          message: `${Math.abs(percentChange).toFixed(1)}% weight loss in ${dateDiff} days. Contact vet immediately.`,
          date: curr.date,
          changePercent: percentChange
        });
      }

      // Flag: >5% drop in 1 week (concerning)
      if (percentChange < -5 && dateDiff <= 7) {
        alerts.push({
          type: 'WEIGHT_LOSS',
          severity: 'MEDIUM',
          message: `${Math.abs(percentChange).toFixed(1)}% weight loss in ${dateDiff} days.`,
          date: curr.date,
          changePercent: percentChange
        });
      }

      // Flag: >15% gain in 1 month (unusual)
      if (percentChange > 15 && dateDiff <= 30) {
        alerts.push({
          type: 'RAPID_WEIGHT_GAIN',
          severity: 'MEDIUM',
          message: `Unusual ${percentChange.toFixed(1)}% weight gain in ${dateDiff} days.`,
          date: curr.date,
          changePercent: percentChange
        });
      }
    }

    // Calculate trend (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentWeights = sortedWeights.filter(w => 
      new Date(w.date) >= thirtyDaysAgo
    );

    if (recentWeights.length >= 2) {
      const firstRecent = recentWeights[0].weight;
      const lastRecent = recentWeights[recentWeights.length - 1].weight;
      const trendPercent = ((lastRecent - firstRecent) / firstRecent) * 100;

      if (Math.abs(trendPercent) > 5) {
        alerts.push({
          type: 'TREND_ALERT',
          severity: 'LOW',
          message: `30-day trend: ${trendPercent > 0 ? '+' : ''}${trendPercent.toFixed(1)}%`,
          trend: trendPercent > 0 ? 'gaining' : 'losing'
        });
      }
    }

    return {
      hasAnomalies: alerts.length > 0,
      alerts: alerts,
      summary: this.getSummary(sortedWeights)
    };
  }

  /**
   * Get weight statistics summary
   */
  static getSummary(weights) {
    const values = weights.map(w => w.weight);
    return {
      current: values[values.length - 1],
      min: Math.min(...values),
      max: Math.max(...values),
      average: values.reduce((a, b) => a + b) / values.length
    };
  }

  /**
   * Calculate days between two dates
   */
  static daysBetween(date1, date2) {
    const ms = Math.abs(new Date(date2) - new Date(date1));
    return Math.floor(ms / (24 * 60 * 60 * 1000));
  }
}

// Export for use in Purrfit (Cloudflare Workers)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WeightAnomalyDetector;
}
