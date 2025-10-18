const alertService = require('../services/alertService');

exports.getAllAlerts = async (req, res) => {
  try {
    const alerts = await alertService.getAllAlerts(req.query);
    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getUnreadAlerts = async (req, res) => {
  try {
    const alerts = await alertService.getUnreadAlerts();
    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getAlertById = async (req, res) => {
  try {
    const alert = await alertService.getAlertById(req.params.id);
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alerta no encontrada'
      });
    }
    
    res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const alert = await alertService.markAsRead(req.params.id);
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alerta no encontrada'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Alerta marcada como leída',
      data: alert
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    const result = await alertService.markAllAsRead();
    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} alertas marcadas como leídas`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.deleteAlert = async (req, res) => {
  try {
    const alert = await alertService.deleteAlert(req.params.id);
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alerta no encontrada'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Alerta eliminada exitosamente'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.generateAllAlerts = async (req, res) => {
  try {
    const result = await alertService.generateAllAlerts();
    res.status(200).json({
      success: true,
      message: result.mensaje,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.cleanOldAlerts = async (req, res) => {
  try {
    const result = await alertService.cleanOldAlerts();
    res.status(200).json({
      success: true,
      message: `${result.deletedCount} alertas antiguas eliminadas`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getAlertStats = async (req, res) => {
  try {
    const stats = await alertService.getAlertStats();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};