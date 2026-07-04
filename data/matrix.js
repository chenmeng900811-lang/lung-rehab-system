const STAGES = {
  S1: { name: '入院当天', display: '入院第1天', next: '等待肺功能检查' },
  S2: { name: '术前预康复期', display: '术前准备中', next: '等待手术' },
  S3: { name: '术后0–24小时', display: '术后第1天', next: '术后早期恢复' },
  S4: { name: '术后24小时至拔管前', display: '胸管留置期', next: '等待拔管' },
  S5: { name: '拔管后至出院前', display: '拔管后康复', next: '准备出院' },
  S6: { name: '居家康复期', display: '居家康复', next: '按时复查' }
};

const LEVELS = {
  basic: { name: '基础训练', nurse: '一级/低强度', desc: '适合高龄、肺功能较弱或活动耐受较差患者。' },
  enhance: { name: '强化训练', nurse: '二级/中等强度', desc: '适合肺功能轻中度受损、能够配合训练的患者。' },
  advanced: { name: '进阶训练', nurse: '三级/常规强度', desc: '适合肺功能和活动耐受较好的患者。' }
};

const DOSE = {
  belly: { basic: '5分钟×2次', enhance: '5分钟×3次', advanced: '5分钟×3次' },
  lip: { basic: '5分钟×2次', enhance: '5分钟×3次', advanced: '5分钟×3次' },
  acbt: { basic: '1轮×2次', enhance: '2轮×2次', advanced: '2轮×2次' },
  imt: { basic: '暂不进行', enhance: '15分钟×2次（低负荷）', advanced: '15分钟×2次（常规负荷）' },
  emt: { basic: '徒手训练', enhance: '徒手或低阻力训练', advanced: '呼气阻力训练' },
  cough: { basic: '每4小时1组', enhance: '每4小时1组', advanced: '每4小时1组' }
};

function task(id, title, contentId, type='learn') {
  return { id, title, contentId, type };
}

const TASK_RULES = {
  S1: (level) => [
    task('admission', '学习：入院宣教', '01-01-01'),
    task('check', '学习：检查注意事项', '02-02-01'),
    task('learn-base', '学习：什么是肺康复', '08-01-01'),
    task('belly', '腹式呼吸练习', '08-02-02', 'train'),
    task('lip', '缩唇呼吸练习', '08-03-02', 'train')
  ],
  S2: (level) => [
    task('belly', `腹式呼吸 ${DOSE.belly[level]}`, '08-02-02', 'train'),
    task('lip', `缩唇呼吸 ${DOSE.lip[level]}`, '08-03-02', 'train'),
    task('acbt', `ACBT ${DOSE.acbt[level]}`, '08-04-05', 'train'),
    task('cough-learn', '学习：保护式有效咳嗽', '08-07-03'),
    ...(level === 'basic' ? [] : [task('imt', `吸气肌训练 ${DOSE.imt[level]}`, '08-05-03', 'train')]),
    ...(level === 'advanced' ? [task('emt', `呼气肌训练 ${DOSE.emt[level]}`, '08-06-02', 'train')] : [])
  ],
  S3: () => [
    task('pain', '疼痛评分', '05-02-02'),
    task('tube', '学习：胸腔引流管作用', '09-01-01'),
    task('belly', '腹式呼吸：按医护指导完成', '08-02-02', 'train'),
    task('lip', '缩唇呼吸：按医护指导完成', '08-03-02', 'train')
  ],
  S4: (level) => [
    task('tube-protect', '学习：胸管保护', '09-03-01'),
    task('belly', `腹式呼吸 ${DOSE.belly[level]}`, '08-02-02', 'train'),
    task('lip', `缩唇呼吸 ${DOSE.lip[level]}`, '08-03-02', 'train'),
    task('acbt', `ACBT ${DOSE.acbt[level]}`, '08-04-05', 'train'),
    task('cough', `保护式有效咳嗽 ${DOSE.cough[level]}`, '08-07-03', 'train'),
    ...(level === 'basic' ? [] : [task('imt', '低负荷吸气肌训练（医护确认后）', '08-05-03', 'train')])
  ],
  S5: (level) => [
    task('home', '学习：出院后如何继续肺康复', '06-08-01'),
    task('belly', `腹式呼吸 ${DOSE.belly[level]}`, '08-02-02', 'train'),
    task('lip', `缩唇呼吸 ${DOSE.lip[level]}`, '08-03-02', 'train'),
    task('acbt', `ACBT ${DOSE.acbt[level]}`, '08-04-05', 'train'),
    ...(level === 'basic' ? [] : [task('imt', `吸气肌训练 ${DOSE.imt[level]}`, '08-05-03', 'train'), task('emt', `呼气肌训练 ${DOSE.emt[level]}`, '08-06-02', 'train')])
  ],
  S6: (level) => [
    task('home', '居家肺康复训练', '06-08-01'),
    task('review', '复查提醒', '06-06-01'),
    task('belly', `腹式呼吸 ${DOSE.belly[level]}`, '08-02-02', 'train'),
    task('lip', `缩唇呼吸 ${DOSE.lip[level]}`, '08-03-02', 'train'),
    task('acbt', `ACBT ${DOSE.acbt[level]}`, '08-04-05', 'train'),
    ...(level === 'basic' ? [] : [task('imt', `吸气肌训练 ${DOSE.imt[level]}`, '08-05-03', 'train')])
  ]
};
