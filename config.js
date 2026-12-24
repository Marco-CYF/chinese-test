/* ===== 老師只需要改這個檔案 ===== */
window.CONFIG = {
  // 網站標題
  TITLE: '116 會考國文總複習',

  // 會考第一天(國文在第一天下午)。116 年簡章公布後請核對,不同就改這裡,倒數會自動更新。
  EXAM_DATE: '2027-05-15',

  // 後台接收網址:部署 backend/Code.gs 後,把「網頁應用程式網址」貼在引號內。
  // 留空 = 純單機模式(成績只存在學生自己的手機/電腦)。
  API_URL: 'https://script.google.com/macros/s/AKfycbxaomASQmOGMLDOpZXr2lIlJruZ5tsxUkDoJvP18tZYNFPx_35mWQTgoMGiC6d_ERwe/exec',

  // 每日複習題數、週測題數、模擬考題數與時間(分鐘)
  DAILY_COUNT: 10,
  WEEKLY_COUNT: 20,
  MOCK_COUNT: 42,
  MOCK_MINUTES: 70
};
