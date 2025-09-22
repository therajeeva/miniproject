import { Request, Response } from 'express';
import { SafetyScore } from '../models';
import { calculateSafetyScore } from '../services/safetyScore';

/**
 * Get current safety score for a tourist
 * GET /api/safety-score/:touristId/current
 */
export const getCurrentSafetyScore = async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;

    // Authorization check - tourist can only view their own score, police can view all
    if (req.user?.userType === 'tourist' && req.user.userId !== touristId) {
      res.status(403).json({
        success: false,
        message: 'You can only view your own safety score',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    // Get the most recent safety score
    const currentScore = await SafetyScore.findOne({ touristId })
      .sort({ timestamp: -1 })
      .populate('touristId', 'name email profilePicture');

    if (!currentScore) {
      // If no score exists, calculate one
      try {
        const newScore = await calculateSafetyScore(touristId);
        
        const populatedScore = await SafetyScore.findById(newScore._id)
          .populate('touristId', 'name email profilePicture');

        res.status(200).json({
          success: true,
          message: 'Safety score calculated successfully',
          data: {
            safetyScore: populatedScore,
            isNew: true
          }
        });
        return;
      } catch (calculationError) {
        res.status(500).json({
          success: false,
          message: 'No safety score found and calculation failed',
          error: 'SAFETY_SCORE_CALCULATION_ERROR'
        });
        return;
      }
    }

    // Check if score is recent (less than 1 hour old)
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);
    
    const isRecent = currentScore.timestamp >= oneHourAgo;

    res.status(200).json({
      success: true,
      data: {
        safetyScore: currentScore,
        isRecent,
        lastCalculated: currentScore.timestamp
      }
    });

  } catch (error) {
    console.error('Get current safety score error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve current safety score',
      error: 'GET_SAFETY_SCORE_ERROR'
    });
  }
};

/**
 * Get safety score history for a tourist
 * GET /api/safety-score/:touristId/history
 */
export const getSafetyScoreHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    const { 
      limit = 20, 
      page = 1, 
      startDate, 
      endDate,
      riskLevel,
      anomalyOnly = false
    } = req.query;

    // Authorization check
    if (req.user?.userType === 'tourist' && req.user.userId !== touristId) {
      res.status(403).json({
        success: false,
        message: 'You can only view your own safety score history',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    // Build query
    const query: any = { touristId };
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate as string);
      if (endDate) query.timestamp.$lte = new Date(endDate as string);
    }
    
    if (riskLevel) query.riskLevel = riskLevel;
    if (anomalyOnly === 'true') query.anomalyFlag = true;

    // Pagination
    const limitNum = parseInt(limit as string);
    const pageNum = parseInt(page as string);
    const skip = (pageNum - 1) * limitNum;

    // Get safety scores with pagination
    const [scores, total] = await Promise.all([
      SafetyScore.find(query)
        .sort({ timestamp: -1 })
        .limit(limitNum)
        .skip(skip)
        .populate('touristId', 'name email'),
      SafetyScore.countDocuments(query)
    ]);

    // Calculate statistics
    const stats = await calculateSafetyScoreStats(touristId, query);

    res.status(200).json({
      success: true,
      data: {
        scores,
        stats,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum)
        }
      }
    });

  } catch (error) {
    console.error('Get safety score history error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve safety score history',
      error: 'GET_HISTORY_ERROR'
    });
  }
};

/**
 * Trigger manual safety score recalculation
 * POST /api/safety-score/:touristId/recalculate
 */
export const recalculateSafetyScore = async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    const { force = false } = req.body;

    // Authorization check - tourist can recalculate their own, police can recalculate any
    if (req.user?.userType === 'tourist' && req.user.userId !== touristId) {
      res.status(403).json({
        success: false,
        message: 'You can only recalculate your own safety score',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    // Check if recent calculation exists (unless force is true)
    if (!force) {
      const recentScore = await SafetyScore.findOne({ touristId })
        .sort({ timestamp: -1 });

      if (recentScore) {
        const tenMinutesAgo = new Date();
        tenMinutesAgo.setMinutes(tenMinutesAgo.getMinutes() - 10);
        
        if (recentScore.timestamp >= tenMinutesAgo) {
          res.status(409).json({
            success: false,
            message: 'Safety score was calculated recently. Use force=true to override',
            error: 'RECENT_CALCULATION_EXISTS',
            data: {
              lastCalculated: recentScore.timestamp,
              currentScore: recentScore.numericScore
            }
          });
          return;
        }
      }
    }

    // Perform calculation
    const newScore = await calculateSafetyScore(touristId);
    
    const populatedScore = await SafetyScore.findById(newScore._id)
      .populate('touristId', 'name email profilePicture');

    res.status(201).json({
      success: true,
      message: 'Safety score recalculated successfully',
      data: {
        safetyScore: populatedScore,
        triggered: {
          by: req.user?.userType,
          userId: req.user?.userId,
          forced: force,
          timestamp: new Date()
        }
      }
    });

  } catch (error) {
    console.error('Recalculate safety score error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to recalculate safety score',
      error: 'RECALCULATION_ERROR'
    });
  }
};

/**
 * Get safety score trends and analytics
 * GET /api/safety-score/:touristId/trends
 */
export const getSafetyScoreTrends = async (req: Request, res: Response): Promise<void> => {
  try {
    const { touristId } = req.params;
    const { timeframe = '7d' } = req.query;

    // Authorization check
    if (req.user?.userType === 'tourist' && req.user.userId !== touristId) {
      res.status(403).json({
        success: false,
        message: 'You can only view your own safety trends',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    // Calculate timeframe
    let startDate = new Date();
    switch (timeframe) {
      case '24h':
        startDate.setHours(startDate.getHours() - 24);
        break;
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      default:
        startDate.setDate(startDate.getDate() - 7);
    }

    // Get safety scores for the timeframe
    const scores = await SafetyScore.find({
      touristId,
      timestamp: { $gte: startDate }
    }).sort({ timestamp: 1 });

    if (scores.length === 0) {
      res.status(404).json({
        success: false,
        message: 'No safety score data available for the specified timeframe',
        error: 'NO_DATA_AVAILABLE'
      });
      return;
    }

    // Calculate trends
    const trends = calculateTrends(scores);
    
    // Get latest risk prediction
    const latestScore = scores[scores.length - 1];
    const riskPrediction = latestScore.riskTrends || null;

    res.status(200).json({
      success: true,
      data: {
        timeframe,
        trends,
        riskPrediction,
        dataPoints: scores.length,
        dateRange: {
          start: startDate,
          end: new Date()
        }
      }
    });

  } catch (error) {
    console.error('Get safety score trends error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve safety score trends',
      error: 'GET_TRENDS_ERROR'
    });
  }
};

/**
 * Get safety score dashboard summary (Police only)
 * GET /api/safety-score/dashboard
 */
export const getSafetyScoreDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only police can access dashboard
    if (req.user?.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required',
        error: 'ACCESS_DENIED'
      });
      return;
    }

    const { limit = 10 } = req.query;

    // Get critical risk tourists
    const criticalRiskTourists = await SafetyScore.aggregate([
      {
        $match: {
          timestamp: {
            $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) // Last 2 hours
          }
        }
      },
      {
        $sort: { touristId: 1, timestamp: -1 }
      },
      {
        $group: {
          _id: '$touristId',
          latestScore: { $first: '$$ROOT' }
        }
      },
      {
        $match: {
          'latestScore.riskLevel': { $in: ['red', 'yellow'] }
        }
      },
      {
        $sort: { 'latestScore.numericScore': 1 }
      },
      {
        $limit: parseInt(limit as string)
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'tourist'
        }
      }
    ]);

    // Get anomaly alerts
    const anomalyAlerts = await SafetyScore.find({
      anomalyFlag: true,
      timestamp: {
        $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      }
    })
    .sort({ timestamp: -1 })
    .limit(20)
    .populate('touristId', 'name email profilePicture');

    // Calculate overall statistics
    const overallStats = await SafetyScore.aggregate([
      {
        $match: {
          timestamp: {
            $gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
          }
        }
      },
      {
        $group: {
          _id: null,
          avgScore: { $avg: '$numericScore' },
          totalTourists: { $addToSet: '$touristId' },
          redAlerts: {
            $sum: { $cond: [{ $eq: ['$riskLevel', 'red'] }, 1, 0] }
          },
          yellowAlerts: {
            $sum: { $cond: [{ $eq: ['$riskLevel', 'yellow'] }, 1, 0] }
          },
          anomalies: {
            $sum: { $cond: ['$anomalyFlag', 1, 0] }
          }
        }
      }
    ]);

    const stats = overallStats[0] || {
      avgScore: 0,
      totalTourists: [],
      redAlerts: 0,
      yellowAlerts: 0,
      anomalies: 0
    };

    res.status(200).json({
      success: true,
      data: {
        criticalRiskTourists,
        anomalyAlerts,
        statistics: {
          averageScore: Math.round(stats.avgScore || 0),
          totalTourists: stats.totalTourists.length,
          redAlerts: stats.redAlerts,
          yellowAlerts: stats.yellowAlerts,
          anomalies: stats.anomalies
        },
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Get safety score dashboard error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve safety score dashboard',
      error: 'DASHBOARD_ERROR'
    });
  }
};

// ===== HELPER FUNCTIONS =====

/**
 * Calculate safety score statistics
 */
const calculateSafetyScoreStats = async (touristId: string, query: any): Promise<any> => {
  try {
    const stats = await SafetyScore.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          avgScore: { $avg: '$numericScore' },
          minScore: { $min: '$numericScore' },
          maxScore: { $max: '$numericScore' },
          anomalyCount: { $sum: { $cond: ['$anomalyFlag', 1, 0] } },
          redCount: { $sum: { $cond: [{ $eq: ['$riskLevel', 'red'] }, 1, 0] } },
          yellowCount: { $sum: { $cond: [{ $eq: ['$riskLevel', 'yellow'] }, 1, 0] } },
          greenCount: { $sum: { $cond: [{ $eq: ['$riskLevel', 'green'] }, 1, 0] } },
          totalRecords: { $sum: 1 }
        }
      }
    ]);

    return stats[0] || {
      avgScore: 0,
      minScore: 0,
      maxScore: 0,
      anomalyCount: 0,
      redCount: 0,
      yellowCount: 0,
      greenCount: 0,
      totalRecords: 0
    };
  } catch (error) {
    console.error('Calculate safety score stats error:', error);
    return {
      avgScore: 0,
      minScore: 0,
      maxScore: 0,
      anomalyCount: 0,
      redCount: 0,
      yellowCount: 0,
      greenCount: 0,
      totalRecords: 0
    };
  }
};

/**
 * Calculate trends from safety score data
 */
const calculateTrends = (scores: any[]): any => {
  if (scores.length < 2) {
    return {
      direction: 'stable',
      change: 0,
      changePercentage: 0,
      averageScore: scores[0]?.numericScore || 0
    };
  }

  const firstScore = scores[0].numericScore;
  const lastScore = scores[scores.length - 1].numericScore;
  const change = lastScore - firstScore;
  const changePercentage = firstScore > 0 ? (change / firstScore) * 100 : 0;
  
  let direction = 'stable';
  if (changePercentage > 5) direction = 'improving';
  else if (changePercentage < -5) direction = 'deteriorating';

  const averageScore = scores.reduce((sum, score) => sum + score.numericScore, 0) / scores.length;

  return {
    direction,
    change: Math.round(change),
    changePercentage: Math.round(changePercentage * 100) / 100,
    averageScore: Math.round(averageScore),
    dataPoints: scores.length,
    timeSpan: {
      start: scores[0].timestamp,
      end: scores[scores.length - 1].timestamp
    }
  };
};