async (page) => {
  await page.getByRole('button', { name: 'تأملاتي' }).first().click();
  await page.waitForSelector('text=كل حكاية تبدأ بكلمة.', { timeout: 5000 });
  await page.waitForSelector('text=اكتب شيئًا تحب أن تتذكره بعد عام.');
  const firstBtn = page.getByRole('button', { name: 'اكتب خاطرتك الأولى' });
  await firstBtn.waitFor();

  await firstBtn.click();
  await page.getByPlaceholder('عنوان الخاطرة (اختياري)').fill('تأمل الصباح');
  const richBox = page.getByRole('textbox', { name: 'نص الخاطرة' });
  await richBox.click();
  await page.keyboard.type('كتبت هذه السطور في هدوء الفجر.');
  await page.waitForSelector('text=تم حفظ المسودة تلقائياً', { timeout: 4000 });

  await page.getByPlaceholder('أضف وسماً واضغط Enter (مثلاً: امتنان)').fill('امتنان');
  await page.getByRole('button', { name: 'إضافة', exact: true }).click();
  await page.getByRole('button', { name: 'اختيار رسالة' }).click();
  await page.locator('.max-h-40 button').first().click();

  await page.getByRole('button', { name: 'حفظ الخاطرة' }).click();
  await page.waitForSelector('text=تم حفظ الخاطرة في دفترك', { timeout: 4000 });
  await page.waitForSelector('text=تأمل الصباح', { timeout: 4000 });

  await page.evaluate(async () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const oneMonthAgo = new Date(now);
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const oneYearAgo = new Date(now);
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const req = indexedDB.open('risala_db_v1', 1);
    await new Promise((resolve, reject) => {
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('kv', 'readwrite');
        const store = tx.objectStore('kv');
        const getReq = store.get('journalEntries');
        getReq.onsuccess = () => {
          const cur = Array.isArray(getReq.result) ? getReq.result : [];
          const added = [
            {
              id: 'mem-1m',
              title: 'ذكرى الشهر الماضي',
              body: 'تأمل جميل كتبته قبل شهر تماماً.',
              tags: ['ذكرى'],
              isFavorite: true,
              mediaDataUrls: [],
              entryDateKey: keyOf(oneMonthAgo),
              createdAt: oneMonthAgo.toISOString(),
              updatedAt: oneMonthAgo.toISOString(),
            },
            {
              id: 'mem-1y',
              title: 'حكاية العام الماضي',
              body: 'رسالة إلى نفسي من قبل عام كامل.',
              tags: ['عام'],
              mediaDataUrls: [],
              entryDateKey: keyOf(oneYearAgo),
              createdAt: oneYearAgo.toISOString(),
              updatedAt: oneYearAgo.toISOString(),
            },
            ...cur,
          ];
          store.put(added, 'journalEntries');
          tx.oncomplete = resolve;
        };
      };
      req.onerror = reject;
    });
  });

  await page.reload();
  await page.getByRole('button', { name: 'تأملاتي' }).first().click();
  await page.waitForSelector('text=في مثل هذا اليوم', { timeout: 5000 });
  await page.waitForSelector('text=قبل شهر');
  await page.waitForSelector('text=قبل عام');
  await page.screenshot({ path: '.playwright-cli/journal-timeline-v2.png' });

  await page.getByRole('button', { name: 'الإحصائيات والخريطة', exact: true }).click();
  await page.waitForSelector('text=خريطة النشاط السنوية', { timeout: 4000 });
  await page.locator('text=خريطة النشاط السنوية').scrollIntoViewIfNeeded();
  await page.screenshot({ path: '.playwright-cli/journal-heatmap.png' });

  await page.getByRole('button', { name: /^الخواطر \(/ }).click();
  await page.locator('button[aria-label="نقل إلى سلة المحذوفات"]').first().click();
  await page.waitForSelector('text=تم نقل الخاطرة إلى سلة المحذوفات', { timeout: 4000 });
  await page.getByRole('button', { name: /^سلة المحذوفات \(/ }).click();
  await page.waitForSelector('text=استعادة', { timeout: 4000 });
  await page.getByRole('button', { name: 'استعادة' }).first().click();
  await page.waitForSelector('text=تمت استعادة الخاطرة', { timeout: 4000 });
  await page.getByRole('button', { name: /^الخواطر \(/ }).click();
  await page.waitForSelector('text=في مثل هذا اليوم', { timeout: 4000 });

  await page.getByRole('button', { name: 'حماية الدفتر' }).click();
  await page.getByPlaceholder('الرمز الجديد (4–6 أرقام)').fill('1234');
  await page.getByPlaceholder('تأكيد الرمز').fill('1234');
  await page.getByRole('button', { name: 'تفعيل القفل' }).click();
  await page.waitForSelector('text=تم تفعيل حماية الدفتر', { timeout: 4000 });
  await page.getByRole('button', { name: 'قفل الآن' }).click();
  await page.waitForSelector('text=دفتر تأملاتي مقفل', { timeout: 4000 });
  await page.getByPlaceholder('••••').fill('1234');
  await page.getByRole('button', { name: 'فتح الدفتر' }).click();
  await page.waitForSelector('text=في مثل هذا اليوم', { timeout: 4000 });

  await page.getByRole('button', { name: 'التقويم', exact: true }).click();
  await page.waitForSelector('text=+ إضافة خاطرة لهذا اليوم', { timeout: 4000 });
  await page.getByRole('button', { name: /^الخواطر \(/ }).click();
  await page.waitForSelector('text=في مثل هذا اليوم', { timeout: 4000 });
  await page.getByRole('button', { name: 'إخفاء هذه الذكرى' }).first().click();
  await page.waitForSelector('text=تم إخفاء الذكرى من «في مثل هذا اليوم»', { timeout: 4000 });
  await page.getByRole('button', { name: /إظهار الذكريات المخفية/ }).click();
  await page.waitForSelector('text=تم إظهار جميع الذكريات المخفية', { timeout: 4000 });

  await page.getByRole('button', { name: 'تصدير', exact: true }).click();
  const [mdDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Markdown/ }).click(),
  ]);
  await page.getByRole('button', { name: 'تصدير', exact: true }).click();
  const [pdfDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /ملف PDF/ }).click(),
  ]);

  return {
    verified: true,
    mdFile: mdDownload.suggestedFilename(),
    pdfFile: pdfDownload.suggestedFilename(),
  };
}
