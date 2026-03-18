/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Delete, 
  Plus, 
  History, 
  Settings,
  X,
  Check,
  RotateCcw,
  Wallet,
  Trash2,
  Calendar,
  Edit2,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, startOfMonth, endOfMonth, isWithinInterval, startOfWeek, endOfWeek, addMonths, subMonths, setDate, isAfter, subDays } from 'date-fns';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
type Category = {
  id: string;
  name: string;
  color: string;
};

type Transaction = {
  id: string;
  amount: number;
  categoryId: string;
  timestamp: number;
  memo?: string;
};

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'others', name: 'その他', color: 'bg-slate-500' },
];

const COLORS = [
  'bg-orange-500', 'bg-blue-500', 'bg-green-500', 'bg-purple-500', 
  'bg-pink-500', 'bg-slate-500', 'bg-red-500', 'bg-emerald-500', 'bg-indigo-500'
];

export default function App() {
  // State
  const [budget, setBudget] = useState<number>(() => {
    const saved = localStorage.getItem('kakeibo_budget');
    return saved ? parseInt(saved, 10) : 50000;
  });
  const [budgetStartDay, setBudgetStartDay] = useState<number>(() => {
    const saved = localStorage.getItem('kakeibo_budget_start_day');
    return saved ? parseInt(saved, 10) : 1;
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('kakeibo_transactions');
    return saved ? JSON.parse(saved) : [];
  });
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('kakeibo_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
  });
  
  const [currentInput, setCurrentInput] = useState<string>('0');
  const [currentMemo, setCurrentMemo] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => categories[0]?.id || 'others');
  const [lastTappedCategoryId, setLastTappedCategoryId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [tempBudgetInput, setTempBudgetInput] = useState<string>('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLORS[0]);

  // Persist data
  useEffect(() => {
    localStorage.setItem('kakeibo_budget', budget.toString());
  }, [budget]);

  useEffect(() => {
    localStorage.setItem('kakeibo_budget_start_day', budgetStartDay.toString());
  }, [budgetStartDay]);

  useEffect(() => {
    localStorage.setItem('kakeibo_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('kakeibo_categories', JSON.stringify(categories));
  }, [categories]);

  // Derived state: Budget Period filtering
  const budgetPeriod = useMemo(() => {
    const today = new Date();
    let start = setDate(today, budgetStartDay);
    start.setHours(0, 0, 0, 0);
    
    if (isAfter(start, today)) {
      start = subMonths(start, 1);
    }
    
    const end = subDays(addMonths(start, 1), 1);
    end.setHours(23, 59, 59, 999);
    
    return { start, end };
  }, [budgetStartDay]);

  const currentMonthTransactions = useMemo(() => {
    return transactions.filter(t => 
      isWithinInterval(new Date(t.timestamp), { start: budgetPeriod.start, end: budgetPeriod.end })
    );
  }, [transactions, budgetPeriod]);

  const groupedTransactions = useMemo(() => {
    const groups: { [key: string]: Transaction[] } = {};
    transactions.forEach(t => {
      const weekStart = startOfWeek(new Date(t.timestamp), { weekStartsOn: 1 });
      const key = format(weekStart, 'yyyy/MM/dd');
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [transactions]);

  const totalSpentThisMonth = useMemo(() => {
    return currentMonthTransactions.reduce((sum, t) => sum + t.amount, 0);
  }, [currentMonthTransactions]);

  const remainingBudget = budget - totalSpentThisMonth;

  // Handlers
  const handleKeyPress = (key: string) => {
    if (key === 'C') {
      setCurrentInput('0');
      return;
    }
    if (key === 'backspace') {
      setCurrentInput(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
      return;
    }
    
    setCurrentInput(prev => {
      if (prev === '0') return key;
      if (prev.length >= 8) return prev; // Limit to 8 digits
      return prev + key;
    });
  };

  const handleAddTransaction = () => {
    const amount = parseInt(currentInput, 10);
    if (amount <= 0) return;

    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      amount,
      categoryId: selectedCategoryId,
      timestamp: Date.now(),
      memo: currentMemo.trim() || undefined,
    };

    setTransactions(prev => [newTransaction, ...prev]);
    setCurrentInput('0');
    setCurrentMemo('');
  };

  const handleCategoryPress = (categoryId: string) => {
    if (lastTappedCategoryId === categoryId) {
      handleAddTransaction();
      setLastTappedCategoryId(null);
    } else {
      setSelectedCategoryId(categoryId);
      setLastTappedCategoryId(categoryId);
    }
  };

  const handleUpdateTransaction = () => {
    if (!editingTransaction) return;
    
    setTransactions(prev => prev.map(t => 
      t.id === editingTransaction.id ? editingTransaction : t
    ));
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = (id: string) => {
    if (confirm('この項目を削除しますか？')) {
      setTransactions(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleReset = () => {
    if (confirm('すべての記録を消去しますか？')) {
      setTransactions([]);
      setCurrentInput('0');
      setCurrentMemo('');
    }
  };

  const updateBudget = () => {
    const val = parseInt(tempBudgetInput, 10);
    if (!isNaN(val) && val >= 0) {
      setBudget(val);
    }
  };

  const addCategory = () => {
    if (!newCatName.trim()) return;
    const newCat: Category = {
      id: crypto.randomUUID(),
      name: newCatName,
      color: newCatColor,
    };
    // 新しいカテゴリーを先頭に追加（「その他」は常に最後になるように、既存のリストの前に挿入）
    setCategories(prev => [newCat, ...prev]);
    setNewCatName('');
  };

  const removeCategory = (id: string) => {
    if (categories.length <= 1) {
      alert('少なくとも1つのカテゴリーが必要です。');
      return;
    }
    setCategories(prev => prev.filter(c => c.id !== id));
    if (selectedCategoryId === id) {
      setSelectedCategoryId(categories.find(c => c.id !== id)?.id || '');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden">
      {/* Header / Budget Display */}
      <header className="bg-white p-6 border-b border-slate-100 relative">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-slate-400" />
            <h1 className="text-sm font-bold tracking-widest text-slate-400 uppercase">
              {format(budgetPeriod.start, 'MM/dd')} - {format(budgetPeriod.end, 'MM/dd')} 残高
            </h1>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setShowHistory(true)}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <History size={20} className="text-slate-600" />
            </button>
            <button 
              onClick={() => {
                setTempBudgetInput(budget.toString());
                setShowSettings(true);
              }}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <Settings size={20} className="text-slate-600" />
            </button>
          </div>
        </div>
        
        <div className="flex flex-col items-center py-4">
          <motion.div 
            key={remainingBudget}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              "text-5xl font-light tracking-tighter mb-1",
              remainingBudget < 0 ? "text-red-500" : "text-slate-900"
            )}
          >
            ¥{remainingBudget.toLocaleString()}
          </motion.div>
          <div className="text-xs text-slate-400 font-medium">
            今月の予算: ¥{budget.toLocaleString()} / 支出: ¥{totalSpentThisMonth.toLocaleString()}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-slate-100 rounded-full mt-4 overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, (totalSpentThisMonth / budget) * 100)}%` }}
            className={cn(
              "h-full transition-colors duration-500",
              totalSpentThisMonth > budget ? "bg-red-500" : "bg-emerald-500"
            )}
          />
        </div>
      </header>

      {/* Main Input Area */}
      <main className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto">
        {/* Amount Display */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-end shadow-sm">
          <div className="text-3xl font-mono font-medium tracking-tight">
            ¥{parseInt(currentInput, 10).toLocaleString()}
          </div>
        </div>

        {/* Keypad - 3 Column Layout */}
        <div className="grid grid-cols-3 gap-2">
          {[7, 8, 9, 4, 5, 6, 1, 2, 3, 'C', 0, 'backspace'].map((key) => (
            <button
              key={key.toString()}
              onClick={() => handleKeyPress(key.toString())}
              className={cn(
                "h-16 rounded-2xl flex items-center justify-center text-xl font-medium transition-all active:scale-95",
                typeof key === 'number' || key === '0' 
                  ? "bg-white border border-slate-200 shadow-sm hover:bg-slate-50" 
                  : "bg-slate-200 text-slate-600 hover:bg-slate-300"
              )}
            >
              {key === 'backspace' ? <Delete size={20} /> : key}
            </button>
          ))}
        </div>

        {/* Category Selection - 同じカテゴリーを2回押すと登録 */}
        <div className="grid grid-cols-3 gap-2 mt-auto">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryPress(cat.id)}
              className={cn(
                "flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all min-h-[64px] active:scale-95",
                selectedCategoryId === cat.id 
                  ? "border-slate-900 bg-white shadow-sm scale-105 text-slate-900" 
                  : "border-transparent bg-slate-100 text-slate-600"
              )}
            >
              <div className={cn("w-3 h-3 rounded-full mb-2 shrink-0", cat.color)} />
              <span className="text-xs font-bold truncate w-full text-center leading-tight">{cat.name}</span>
            </button>
          ))}
        </div>
      </main>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
          >
            <motion.div 
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl h-[80vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <History className="text-slate-400" />
                  履歴
                </h2>
                <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X size={24} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {transactions.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
                    <Wallet size={48} strokeWidth={1} />
                    <p>履歴がありません</p>
                  </div>
                ) : (
                  groupedTransactions.map(([weekKey, weekTransactions]) => (
                    <div key={weekKey} className="space-y-3">
                      <div className="flex items-center gap-2 px-2">
                        <div className="h-px flex-1 bg-slate-100" />
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Week of {weekKey}
                        </span>
                        <div className="h-px flex-1 bg-slate-100" />
                      </div>
                      {weekTransactions.map((t) => {
                        const cat = categories.find(c => c.id === t.categoryId);
                        return (
                          <div key={t.id} className="flex flex-col p-4 bg-slate-50 rounded-2xl border border-slate-100 group">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-4">
                                <div className={cn("w-2 h-10 rounded-full", cat?.color || 'bg-slate-400')} />
                                <div>
                                  <div className="font-bold text-slate-700">{cat?.name || '不明なカテゴリ'}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {format(t.timestamp, 'yyyy/MM/dd HH:mm')}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-lg mr-2">¥{t.amount.toLocaleString()}</span>
                                <button 
                                  onClick={() => setEditingTransaction(t)}
                                  className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
                                >
                                  <Edit2 size={18} />
                                </button>
                                <button 
                                  onClick={() => handleDeleteTransaction(t.id)}
                                  className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </div>
                            {t.memo && (
                              <div className="mt-1 px-6 text-xs text-slate-500 italic flex items-start gap-1">
                                <FileText size={12} className="mt-0.5 shrink-0" />
                                <span className="whitespace-pre-wrap break-words">{t.memo}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100">
                <button 
                  onClick={handleReset}
                  className="w-full py-4 text-red-500 font-bold flex items-center justify-center gap-2 hover:bg-red-50 rounded-2xl transition-colors"
                >
                  <RotateCcw size={18} />
                  データをリセット
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Transaction Modal */}
      <AnimatePresence>
        {editingTransaction && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Edit2 className="text-slate-400" />
                  項目の編集
                </h2>
                <button onClick={() => setEditingTransaction(null)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-4">
                {/* Edit Amount */}
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">金額</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">¥</span>
                    <input 
                      type="number" 
                      value={editingTransaction.amount}
                      onChange={(e) => setEditingTransaction({...editingTransaction, amount: parseInt(e.target.value, 10) || 0})}
                      className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-8 pr-4 font-mono font-bold text-xl focus:ring-2 focus:ring-slate-900 transition-all"
                    />
                  </div>
                </div>

                {/* Edit Category */}
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">カテゴリー</label>
                  <div className="grid grid-cols-3 gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setEditingTransaction({...editingTransaction, categoryId: cat.id})}
                        className={cn(
                          "py-2 px-1 rounded-xl border-2 text-[10px] font-bold transition-all",
                          editingTransaction.categoryId === cat.id 
                            ? "border-slate-900 bg-white shadow-sm" 
                            : "border-transparent bg-slate-100 text-slate-500"
                        )}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Edit Memo（改行可） */}
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">備考（メモ）</label>
                  <textarea 
                    value={editingTransaction.memo || ''}
                    onChange={(e) => setEditingTransaction({...editingTransaction, memo: e.target.value})}
                    className="w-full bg-slate-100 border-none rounded-2xl py-3 px-4 text-sm focus:ring-2 focus:ring-slate-900 outline-none transition-all resize-y min-h-[80px]"
                    placeholder="メモを入力（改行OK）..."
                    rows={4}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    onClick={() => setEditingTransaction(null)}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    キャンセル
                  </button>
                  <button 
                    onClick={handleUpdateTransaction}
                    className="flex-1 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                  >
                    <Check size={20} />
                    更新する
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl max-h-[90vh] flex flex-col"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Settings className="text-slate-400" />
                  設定
                </h2>
                <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-8 pr-2">
                {/* Budget Section */}
                <section className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Monthly Budget</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">¥</span>
                        <input 
                          type="number" 
                          value={tempBudgetInput}
                          onChange={(e) => setTempBudgetInput(e.target.value)}
                          className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-8 pr-4 font-mono font-bold text-xl focus:ring-2 focus:ring-slate-900 transition-all"
                          placeholder="50000"
                        />
                      </div>
                      <button 
                        onClick={updateBudget}
                        className="px-6 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all"
                      >
                        保存
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">集計開始日</label>
                    <div className="flex items-center gap-4 bg-slate-100 p-4 rounded-2xl">
                      <input 
                        type="range" 
                        min="1" 
                        max="28" 
                        value={budgetStartDay}
                        onChange={(e) => setBudgetStartDay(parseInt(e.target.value))}
                        className="flex-1 accent-slate-900"
                      />
                      <span className="font-mono font-bold text-lg w-12 text-center">{budgetStartDay}日</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2">※毎月{budgetStartDay}日から翌月{budgetStartDay - 1 === 0 ? 28 : budgetStartDay - 1}日までを集計期間とします。</p>
                  </div>
                </section>

                {/* Categories Section */}
                <section>
                  <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">カテゴリー設定</label>
                  
                  {/* Category List */}
                  <div className="space-y-2 mb-4">
                    {categories.map((cat) => (
                      <div key={cat.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className={cn("w-3 h-8 rounded-full", cat.color)} />
                          <span className="font-bold text-slate-700">{cat.name}</span>
                        </div>
                        <button 
                          onClick={() => removeCategory(cat.id)}
                          className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add New Category */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="新しいカテゴリ名"
                        className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                      />
                      <button 
                        onClick={addCategory}
                        className="bg-slate-900 text-white p-2 rounded-xl hover:bg-slate-800"
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {COLORS.map(color => (
                        <button
                          key={color}
                          onClick={() => setNewCatColor(color)}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 transition-all",
                            color,
                            newCatColor === color ? "border-slate-900 scale-110" : "border-transparent"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
