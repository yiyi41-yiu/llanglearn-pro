import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { format, data } = await request.json();

    if (format === "csv") {
      const headers = ["模块", "类型", "内容", "日期", "状态"];
      const rows = data.records?.map((r: any) =>
        [r.module, r.type, r.content, r.date, r.status].map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(",")
      ) || [];
      const csv = [headers.join(","), ...rows].join("\n");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="langlearn-export.csv"',
        },
      });
    }

    if (format === "pdf") {
      // Generate a simple HTML-based PDF-like report
      const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><title>LangLearn Pro 学习报告</title>
<style>
  body { font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #333; }
  h1 { border-bottom: 3px solid #BE9F89; padding-bottom: 10px; }
  h2 { color: #BE9F89; margin-top: 30px; }
  table { width: 100%; border-collapse: collapse; margin: 15px 0; }
  th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; font-size: 14px; }
  th { background: #f5f5f5; }
  .stats { display: flex; gap: 20px; flex-wrap: wrap; }
  .stat { background: #fff5f0; border-radius: 8px; padding: 15px; flex: 1; min-width: 120px; text-align: center; }
  .stat-num { font-size: 24px; font-weight: bold; color: #BE9F89; }
</style></head>
<body>
  <h1>📘 LangLearn Pro 学习报告</h1>
  <p>生成日期: ${new Date().toLocaleDateString("zh-CN")}</p>
  <h2>📊 学习概览</h2>
  <div class="stats">
    <div class="stat"><div class="stat-num">${data.stats?.totalHours || 0}h</div>累计学习</div>
    <div class="stat"><div class="stat-num">${data.stats?.streak || 0}天</div>连续打卡</div>
    <div class="stat"><div class="stat-num">${data.stats?.masteredWords || 0}</div>掌握词卡</div>
    <div class="stat"><div class="stat-num">${data.stats?.weeklyHours || 0}h</div>本周学习</div>
  </div>
  <h2>📝 学习记录</h2>
  <table><tr><th>模块</th><th>类型</th><th>内容</th><th>日期</th></tr>
  ${data.records?.map((r: any) => `<tr><td>${r.module}</td><td>${r.type}</td><td>${r.content}</td><td>${r.date}</td></tr>`).join("") || ""}
  </table>
</body></html>`;
      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": 'attachment; filename="langlearn-report.html"',
        },
      });
    }

    return NextResponse.json({ error: "Invalid format" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function GET() {
  // Simple check
  return NextResponse.json({ status: "Export API ready", formats: ["csv", "pdf"] });
}
