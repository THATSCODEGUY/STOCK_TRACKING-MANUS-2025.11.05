import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Plus, Download, Trash2, Edit2, TrendingUp, TrendingDown, BarChart3 } from 'lucide-react';
import '../styles/stock-tracker.css';

interface Trade {
  id: string;
  symbol: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  date: string;
  notes?: string;
}

interface Position {
  symbol: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  totalCost: number;
  currentValue: number;
  profit: number;
  profitRate: number;
}

export default function Home() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    symbol: '',
    type: 'buy' as 'buy' | 'sell',
    quantity: '',
    price: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  // 从LocalStorage加载数据
  useEffect(() => {
    const savedTrades = localStorage.getItem('stock_trades');
    if (savedTrades) {
      setTrades(JSON.parse(savedTrades));
    }
  }, []);

  // 计算持仓
  useEffect(() => {
    const positionMap = new Map<string, Position>();

    trades.forEach((trade) => {
      const existing = positionMap.get(trade.symbol) || {
        symbol: trade.symbol,
        quantity: 0,
        avgCost: 0,
        currentPrice: 0,
        totalCost: 0,
        currentValue: 0,
        profit: 0,
        profitRate: 0,
      };

      if (trade.type === 'buy') {
        const newTotalCost = existing.totalCost + trade.quantity * trade.price;
        const newQuantity = existing.quantity + trade.quantity;
        existing.quantity = newQuantity;
        existing.avgCost = newTotalCost / newQuantity;
        existing.totalCost = newTotalCost;
        existing.currentPrice = trade.price;
      } else {
        existing.quantity -= trade.quantity;
        existing.currentPrice = trade.price;
      }

      existing.currentValue = existing.quantity * existing.currentPrice;
      existing.profit = existing.currentValue - existing.totalCost;
      existing.profitRate = existing.totalCost > 0 ? (existing.profit / existing.totalCost) * 100 : 0;

      positionMap.set(trade.symbol, existing);
    });

    setPositions(Array.from(positionMap.values()).filter((p) => p.quantity > 0));
  }, [trades]);

  // 保存到LocalStorage
  useEffect(() => {
    localStorage.setItem('stock_trades', JSON.stringify(trades));
  }, [trades]);

  const handleAddTrade = () => {
    if (!formData.symbol || !formData.quantity || !formData.price) {
      alert('请填写所有必填字段');
      return;
    }

    if (editingId) {
      setTrades(
        trades.map((t) =>
          t.id === editingId
            ? {
                ...t,
                symbol: formData.symbol.toUpperCase(),
                type: formData.type,
                quantity: parseFloat(formData.quantity),
                price: parseFloat(formData.price),
                date: formData.date,
                notes: formData.notes,
              }
            : t
        )
      );
      setEditingId(null);
    } else {
      const newTrade: Trade = {
        id: Date.now().toString(),
        symbol: formData.symbol.toUpperCase(),
        type: formData.type,
        quantity: parseFloat(formData.quantity),
        price: parseFloat(formData.price),
        date: formData.date,
        notes: formData.notes,
      };
      setTrades([...trades, newTrade]);
    }

    setFormData({
      symbol: '',
      type: 'buy',
      quantity: '',
      price: '',
      date: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setShowForm(false);
  };

  const handleEditTrade = (trade: Trade) => {
    setFormData({
      symbol: trade.symbol,
      type: trade.type,
      quantity: trade.quantity.toString(),
      price: trade.price.toString(),
      date: trade.date,
      notes: trade.notes || '',
    });
    setEditingId(trade.id);
    setShowForm(true);
  };

  const handleDeleteTrade = (id: string) => {
    if (confirm('确定要删除这条交易记录吗?')) {
      setTrades(trades.filter((t) => t.id !== id));
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(trades, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock_trades_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  // 计算汇总数据
  const totalValue = positions.reduce((sum, p) => sum + p.currentValue, 0);
  const totalCost = positions.reduce((sum, p) => sum + p.totalCost, 0);
  const totalProfit = totalValue - totalCost;
  const totalProfitRate = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0;

  // 计算交易统计
  const stats = {
    totalTrades: trades.length,
    buyTrades: trades.filter(t => t.type === 'buy').length,
    sellTrades: trades.filter(t => t.type === 'sell').length,
    totalBuyAmount: trades.filter(t => t.type === 'buy').reduce((sum, t) => sum + t.quantity * t.price, 0),
    totalSellAmount: trades.filter(t => t.type === 'sell').reduce((sum, t) => sum + t.quantity * t.price, 0),
  };

  // 计算持仓占比数据
  const positionChartData = totalValue > 0 ? positions.map(p => ({
    symbol: p.symbol,
    value: p.currentValue,
    percentage: (p.currentValue / totalValue * 100).toFixed(1),
  })).sort((a, b) => b.value - a.value) : [];

  return (
    <div className="stock-tracker">
      {/* Header */}
      <header className="tracker-header">
        <div className="header-content">
          <h1>📈 股票交易跟踪系统</h1>
          <div className="header-actions">
            <Button onClick={() => {
              setEditingId(null);
              setFormData({
                symbol: '',
                type: 'buy',
                quantity: '',
                price: '',
                date: new Date().toISOString().split('T')[0],
                notes: '',
              });
              setShowForm(!showForm);
            }} className="btn-primary">
              <Plus size={18} /> 新增交易
            </Button>
            <Button onClick={handleExport} variant="outline" className="btn-secondary">
              <Download size={18} /> 导出数据
            </Button>
          </div>
        </div>
      </header>

      <main className="tracker-main">
        {/* Summary Cards */}
        <section className="summary-section">
          <Card className="summary-card">
            <div className="card-label">总资产</div>
            <div className="card-value">¥{totalValue.toFixed(2)}</div>
          </Card>
          <Card className="summary-card">
            <div className="card-label">总成本</div>
            <div className="card-value">¥{totalCost.toFixed(2)}</div>
          </Card>
          <Card className={`summary-card ${totalProfit >= 0 ? 'profit' : 'loss'}`}>
            <div className="card-label">总盈亏</div>
            <div className="card-value">¥{totalProfit.toFixed(2)}</div>
            <div className="card-rate">{totalProfitRate.toFixed(2)}%</div>
          </Card>
        </section>

        {/* Statistics Section */}
        {trades.length > 0 && (
          <section className="stats-section">
            <h2>交易统计</h2>
            <div className="stats-grid">
              <Card className="stat-card">
                <div className="stat-icon buy-icon"><TrendingUp size={20} /></div>
                <div className="stat-content">
                  <div className="stat-label">买入笔数</div>
                  <div className="stat-value">{stats.buyTrades}</div>
                </div>
              </Card>
              <Card className="stat-card">
                <div className="stat-icon sell-icon"><TrendingDown size={20} /></div>
                <div className="stat-content">
                  <div className="stat-label">卖出笔数</div>
                  <div className="stat-value">{stats.sellTrades}</div>
                </div>
              </Card>
              <Card className="stat-card">
                <div className="stat-icon"><BarChart3 size={20} /></div>
                <div className="stat-content">
                  <div className="stat-label">总交易笔数</div>
                  <div className="stat-value">{stats.totalTrades}</div>
                </div>
              </Card>
              <Card className="stat-card">
                <div className="stat-icon">💰</div>
                <div className="stat-content">
                  <div className="stat-label">买入总额</div>
                  <div className="stat-value">¥{stats.totalBuyAmount.toFixed(0)}</div>
                </div>
              </Card>
            </div>
          </section>
        )}

        {/* Position Distribution Chart */}
        {positionChartData.length > 0 && (
          <section className="chart-section">
            <h2>持仓分布</h2>
            <div className="chart-container">
              <div className="position-chart">
                {positionChartData.map((pos) => {
                  const maxValue = Math.max(...positionChartData.map(p => parseFloat(p.value.toString())));
                  const height = Math.max(20, (pos.value / maxValue) * 200);
                  return (
                    <div key={pos.symbol} className="chart-item">
                      <div className="chart-bar-wrapper">
                        <div
                          className="chart-bar"
                          style={{ height: `${height}px` }}
                        />
                      </div>
                      <div className="chart-label">{pos.symbol}</div>
                      <div className="chart-value">{pos.percentage}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Add Trade Form */}
        {showForm && (
          <section className="form-section">
            <Card className="form-card">
              <h2>{editingId ? '编辑交易' : '新增交易'}</h2>
              <form className="trade-form">
                <div className="form-group">
                  <label>股票代码</label>
                  <input
                    type="text"
                    placeholder="如: AAPL"
                    value={formData.symbol}
                    onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>交易类型</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as 'buy' | 'sell' })}
                  >
                    <option value="buy">买入</option>
                    <option value="sell">卖出</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>数量</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>价格</label>
                  <input
                    type="number"
                    placeholder="0.00"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>日期</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>备注</label>
                  <input
                    type="text"
                    placeholder="可选"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>

                <div className="form-actions">
                  <Button onClick={handleAddTrade} className="btn-primary">
                    {editingId ? '更新' : '添加'}
                  </Button>
                  <Button
                    onClick={() => {
                      setShowForm(false);
                      setEditingId(null);
                    }}
                    variant="outline"
                    className="btn-secondary"
                  >
                    取消
                  </Button>
                </div>
              </form>
            </Card>
          </section>
        )}

        {/* Positions Table */}
        {positions.length > 0 && (
          <section className="positions-section">
            <h2>当前持仓</h2>
            <div className="table-container">
              <table className="positions-table">
                <thead>
                  <tr>
                    <th>股票</th>
                    <th>数量</th>
                    <th>成本价</th>
                    <th>总成本</th>
                    <th>当前价</th>
                    <th>总资产</th>
                    <th>盈亏</th>
                    <th>收益率</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((pos) => (
                    <tr key={pos.symbol}>
                      <td className="symbol-cell">{pos.symbol}</td>
                      <td>{pos.quantity.toFixed(2)}</td>
                      <td>¥{pos.avgCost.toFixed(2)}</td>
                      <td>¥{pos.totalCost.toFixed(2)}</td>
                      <td>¥{pos.currentPrice.toFixed(2)}</td>
                      <td>¥{pos.currentValue.toFixed(2)}</td>
                      <td className={pos.profit >= 0 ? 'profit' : 'loss'}>
                        ¥{pos.profit.toFixed(2)}
                      </td>
                      <td className={pos.profitRate >= 0 ? 'profit' : 'loss'}>
                        {pos.profitRate.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Trades History */}
        {trades.length > 0 && (
          <section className="trades-section">
            <h2>交易历史</h2>
            <div className="table-container">
              <table className="trades-table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>股票</th>
                    <th>类型</th>
                    <th>数量</th>
                    <th>价格</th>
                    <th>金额</th>
                    <th>备注</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {[...trades].reverse().map((trade) => (
                    <tr key={trade.id}>
                      <td>{trade.date}</td>
                      <td className="symbol-cell">{trade.symbol}</td>
                      <td className={trade.type === 'buy' ? 'buy' : 'sell'}>
                        {trade.type === 'buy' ? '买入' : '卖出'}
                      </td>
                      <td>{trade.quantity}</td>
                      <td>¥{trade.price.toFixed(2)}</td>
                      <td>¥{(trade.quantity * trade.price).toFixed(2)}</td>
                      <td>{trade.notes || '-'}</td>
                      <td className="action-cell">
                        <button
                          className="btn-icon"
                          onClick={() => handleEditTrade(trade)}
                          title="编辑"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="btn-icon delete"
                          onClick={() => handleDeleteTrade(trade.id)}
                          title="删除"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Empty State */}
        {trades.length === 0 && (
          <section className="empty-state">
            <div className="empty-content">
              <div className="empty-icon">📊</div>
              <h3>还没有交易记录</h3>
              <p>点击"新增交易"按钮开始记录您的股票交易</p>
              <Button onClick={() => setShowForm(true)} className="btn-primary">
                <Plus size={18} /> 新增交易
              </Button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
