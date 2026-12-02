
const cats = {
  expense: {
    '饮食': ['早餐','正餐','外卖','奶茶咖啡','零食','买菜','聚餐'],
    '交通': ['高铁/火车','飞机','打车','地铁/公交','加油','停车','共享单车'],
    '居家': ['房租','水电燃气','物业','家居用品','维修'],
    '通讯': ['手机话费','宽带','软件会员'],
    '购物': ['衣物','美妆','数码','日用品'],
    '娱乐社交': ['旅行','电影游戏','送礼','聚会'],
    '医疗健康': ['看病','药品','健身','保险'],
    '学习成长': ['课程','书籍','考试'],
    '其他': ['其他']
  },
  income: {
    '工资': ['工资','奖金'],
    '报销': ['差旅报销','工作报销'],
    '红包': ['红包','礼金'],
    '副业': ['兼职','接单'],
    '其他收入': ['退款','理财收益','其他']
  }
};

const icons = {
  '饮食':'🍜','交通':'🚇','居家':'🏠','通讯':'📱',
  '购物':'🛍️','娱乐社交':'✨','医疗健康':'💊',
  '学习成长':'📚','其他':'◌','工资':'💰',
  '报销':'🧾','红包':'🧧','副业':'💡','其他收入':'＋'
};

const key = 'small-tree-book-v1';

let data;

try {
  data = JSON.parse(localStorage.getItem(key)) || {};
} catch (error) {
  alert('账本数据读取异常，请先不要清理浏览器数据。');
  data = {};
}

data.entries = Array.isArray(data.entries) ? data.entries : [];
data.budget = Number(data.budget) || 0;
data.startingSavings = Number(data.startingSavings) || 0;
data.savingGoal = Number(data.savingGoal) || 0;

let type = 'expense';

const $ = s => document.querySelector(s);

const money = n => '¥' + Number(n || 0).toLocaleString('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

// 使用设备本地日期，避免 UTC 时区偏差
const current = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    alert('保存失败，可能是设备存储空间不足。请先导出备份。');
  }
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function entriesThisMonth() {
  const d = new Date();
  const p = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  return data.entries.filter(e => String(e.date || '').startsWith(p));
}

function totals() {
  const entries = entriesThisMonth();

  return {
    income: entries
      .filter(e => e.type === 'income')
      .reduce((s, e) => s + Number(e.amount || 0), 0),

    expense: entries
      .filter(e => e.type === 'expense')
      .reduce((s, e) => s + Number(e.amount || 0), 0)
  };
}

function render() {
  const t = totals();
  const forecast = t.income - t.expense;
  const used = data.budget
    ? Math.min(t.expense / data.budget * 100, 100)
    : 0;

  $('#forecast').textContent = money(forecast);
  $('#income').textContent = money(t.income);
  $('#expense').textContent = money(t.expense);
  $('#surplus').textContent = money(forecast);

  $('#saved').textContent = money(data.startingSavings);
  $('#projectedSavings').textContent = money(data.startingSavings + forecast);

  $('#goalText').textContent = data.savingGoal
    ? `每月存 ${money(data.savingGoal)}`
    : '还未设置';

  $('#progressBar').style.width = used + '%';

  $('#budgetStatus').textContent = data.budget
    ? `已花 ${money(t.expense)} ／ 本月预算 ${money(data.budget)}`
    : '先设置本月预算吧';

  const all = [...data.entries]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 5);

  $('#recentList').innerHTML = all.length
    ? all.map(e => `
      <div class="entry ${e.type === 'income' ? 'income' : 'expense'}">
        <span class="icon">${icons[e.category] || '◌'}</span>
        <div>
          <b>${escapeHTML(e.subCategory)} · ${escapeHTML(e.category)}</b>
          <small>
            ${escapeHTML(e.date)}
            ${e.optional ? ' · 可省略' : ''}
            ${e.note ? ' · ' + escapeHTML(e.note) : ''}
          </small>
        </div>
        <strong>
          ${e.type === 'income' ? '+' : '-'}${money(e.amount)}
        </strong>
      </div>
    `).join('')
    : '<div class="empty">还没有账单，点击右上角 ＋ 开始记录</div>';

  const groups = {};

  entriesThisMonth()
    .filter(e => e.type === 'expense')
    .forEach(e => {
      groups[e.category] = (groups[e.category] || 0) + Number(e.amount || 0);
    });

  const max = Math.max(...Object.values(groups), 1);

  $('#categoryBars').innerHTML = Object.keys(groups).length
    ? Object.entries(groups)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `
        <div class="bar-row">
          <div class="label">
            <span>${icons[k] || ''} ${escapeHTML(k)}</span>
            <b>${money(v)}</b>
          </div>
          <div class="bar">
            <i style="width:${v / max * 100}%"></i>
          </div>
        </div>
      `).join('')
    : '<p>记一笔支出后这里会显示分类统计。</p>';

  const optional = entriesThisMonth()
    .filter(e => e.type === 'expense' && e.optional)
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  const over = data.budget && t.expense > data.budget;

  if (over) {
    $('#savingTip').textContent =
      `本月已超预算 ${money(t.expense - data.budget)}。优先检查可省略消费。`;
  } else if (optional) {
    $('#savingTip').textContent =
      `本月已标记 ${money(optional)} 的可省略消费；减少其中一半，也能多存 ${money(optional / 2)}。`;
  } else {
    $('#savingTip').textContent =
      '记录几笔账单后，我会帮你发现可减少的消费。';
  }
}

function updateCategory() {
  const list = Object.keys(cats[type]);

  $('#category').innerHTML = list
    .map(x => `<option>${escapeHTML(x)}</option>`)
    .join('');

  updateSub();
}

function updateSub() {
  const list = cats[type][$('#category').value] || [];

  $('#subCategory').innerHTML = list
    .map(x => `<option>${escapeHTML(x)}</option>`)
    .join('');
}

function openEntry(category) {
  type = 'expense';

  document.querySelectorAll('.type-switch button').forEach(b => {
    b.classList.toggle('selected', b.dataset.type === type);
  });

  updateCategory();

  if (category && cats.expense[category]) {
    $('#category').value = category;
    updateSub();
  }

  $('#entryDate').value = current();
  $('#amount').value = '';
  $('#note').value = '';
  $('#optional').checked = false;

  $('#entryDialog').showModal();
  $('#amount').focus();
}

// 关闭弹窗
document.querySelectorAll('[data-close-dialog]').forEach(button => {
  button.onclick = () => {
    document.getElementById(button.dataset.closeDialog).close();
  };
});

// 新增账单
$('#addButton').onclick = () => openEntry();

// 快速记账
$('#quickGrid').innerHTML = ['饮食', '交通', '购物', '更多']
  .map(c => `
    <button data-c="${c}">
      <b>${c === '更多' ? '＋' : icons[c]}</b>
      ${c}
    </button>
  `).join('');

$('#quickGrid').onclick = e => {
  const c = e.target.closest('button')?.dataset.c;
  if (c) openEntry(c === '更多' ? null : c);
};

// 页面导航
document.querySelectorAll('nav button').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('nav button, .page')
      .forEach(x => x.classList.remove('active'));

    b.classList.add('active');
    $('#' + b.dataset.page).classList.add('active');
  };
});

// 收入和支出切换
document.querySelectorAll('.type-switch button').forEach(b => {
  b.onclick = () => {
    type = b.dataset.type;

    document.querySelectorAll('.type-switch button').forEach(x => {
      x.classList.toggle('selected', x === b);
    });

    updateCategory();
  };
});

$('#category').onchange = updateSub;

// 保存账单
$('#entryForm').onsubmit = e => {
  e.preventDefault();

  const amountText = $('#amount').value.trim();
  const amount = Number(amountText);
  const date = $('#entryDate').value;

  if (!amountText || !Number.isFinite(amount) || amount <= 0) {
    alert('请输入正确的金额。');
    return;
  }

  if (!date) {
    alert('请选择日期。');
    return;
  }

  data.entries.push({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random().toString(16).slice(2),
    type,
    category: $('#category').value,
    subCategory: $('#subCategory').value,
    amount,
    date,
    note: $('#note').value.trim(),
    optional: $('#optional').checked
  });

  save();
  $('#entryDialog').close();
  render();
};

// 设置
function openSettings() {
  ['monthlyBudget', 'startingSavings', 'savingGoal'].forEach((id, i) => {
    $('#'+id).value = [
      data.budget,
      data.startingSavings,
      data.savingGoal
    ][i] || '';
  });

  $('#settingsDialog').showModal();
}

$('#settingsButton').onclick = openSettings;
$('#budgetButton').onclick = openSettings;
$('#savingButton').onclick = openSettings;

// 保存预算
$('#settingsForm').onsubmit = e => {
  e.preventDefault();

  data.budget = Math.max(0, Number($('#monthlyBudget').value) || 0);
  data.startingSavings = Math.max(0, Number($('#startingSavings').value) || 0);
  data.savingGoal = Math.max(0, Number($('#savingGoal').value) || 0);

  save();
  $('#settingsDialog').close();
  render();
};

// 清空账单
$('#clearData').onclick = () => {
  if (confirm('确定清空所有账单吗？此操作无法撤销。建议先导出备份。')) {
    data.entries = [];
    save();
    render();
  }
};

// CSV 导出
$('#exportButton').onclick = () => {
  const csvCell = value =>
    '"' + String(value ?? '').replace(/"/g, '""') + '"';

  const rows = [
    ['日期', '类型', '大类', '小类', '金额', '备注', '可省略'],
    ...data.entries.map(e => [
      e.date,
      e.type === 'income' ? '收入' : '支出',
      e.category,
      e.subCategory,
      e.amount,
      e.note,
      e.optional ? '是' : '否'
    ])
  ];

  const content = rows
    .map(row => row.map(csvCell).join(','))
    .join('\r\n');

  const blob = new Blob(['\ufeff' + content], {
    type: 'text/csv;charset=utf-8'
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = '小树账本备份.csv';
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// 云端同步提示
$('#syncButton').onclick = () => {
  alert('云端同步将在下一阶段接入。当前数据保存在这台设备的浏览器中，请定期导出备份。');
};

// 首次渲染
updateCategory();
render();

// ===== 小树账本：完整备份与恢复功能 =====

// 创建完整备份按钮
const backupButton = document.createElement('button');
backupButton.type = 'button';
backupButton.textContent = '完整备份账单　›';

// 创建恢复备份按钮
const restoreButton = document.createElement('button');
restoreButton.type = 'button';
restoreButton.textContent = '恢复历史账单　›';

// 插入到设置页面
const settingsPanel = $('.settings');
const syncButton = $('#syncButton');

settingsPanel.insertBefore(backupButton, syncButton);
settingsPanel.insertBefore(restoreButton, syncButton);

// 创建文件选择器
const backupInput = document.createElement('input');
backupInput.type = 'file';
backupInput.accept = '.json,application/json';
backupInput.hidden = true;
document.body.appendChild(backupInput);

// 导出完整 JSON 备份
backupButton.onclick = () => {
  try {
    const backup = {
      app: '小树账本',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: JSON.parse(JSON.stringify(data))
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: 'application/json;charset=utf-8' }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `小树账本完整备份_${current()}.json`;
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    alert('完整备份已生成，请妥善保存文件。');
  } catch (error) {
    alert('备份失败，请检查浏览器存储空间。');
  }
};

// 点击恢复按钮
restoreButton.onclick = () => {
  backupInput.value = '';
  backupInput.click();
};

// 读取并检查备份文件
backupInput.onchange = async () => {
  const file = backupInput.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const backup = JSON.parse(text);

    const restored = backup.data;

    if (
      backup.app !== '小树账本' ||
      backup.version !== 1 ||
      !restored ||
      !Array.isArray(restored.entries)
    ) {
      throw new Error('备份文件格式不正确');
    }

    const validEntries = restored.entries.every(e =>
      e &&
      typeof e === 'object' &&
      ['income', 'expense'].includes(e.type) &&
      typeof e.date === 'string' &&
      Number.isFinite(Number(e.amount)) &&
      Number(e.amount) > 0
    );

    if (!validEntries) {
      throw new Error('账单数据不完整或格式异常');
    }

    const newData = {
      entries: restored.entries,
      budget: Math.max(0, Number(restored.budget) || 0),
      startingSavings: Math.max(0, Number(restored.startingSavings) || 0),
      savingGoal: Math.max(0, Number(restored.savingGoal) || 0)
    };

    const confirmed = confirm(
      `备份文件包含 ${newData.entries.length} 笔账单。\n\n恢复后，当前账本将被备份文件替换。\n\n建议先备份当前账本，确定继续恢复吗？`
    );

    if (!confirmed) return;

    // 先保存原始数据，以便恢复失败时不丢失当前账本
    const oldData = localStorage.getItem(key);

    try {
      localStorage.setItem(key, JSON.stringify(newData));
      data = newData;
      render();

      alert('恢复成功！你的账本已经恢复。');
    } catch (error) {
      if (oldData !== null) {
        localStorage.setItem(key, oldData);
      }
      throw error;
    }

  } catch (error) {
    alert('恢复失败：' + error.message);
  }
};
