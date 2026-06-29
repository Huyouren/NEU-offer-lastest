#!/usr/bin/env Rscript

args <- commandArgs(trailingOnly = FALSE)
file_arg <- grep("^--file=", args, value = TRUE)
script_path <- if (length(file_arg)) normalizePath(sub("^--file=", "", file_arg[1]), winslash = "/", mustWork = FALSE) else ""
widget_dir <- if (nzchar(script_path)) dirname(script_path) else getwd()

required <- c("plotly", "htmlwidgets", "DT")
missing <- required[!vapply(required, requireNamespace, logical(1), quietly = TRUE)]
if (length(missing)) {
  stop(
    "Please install required packages before generating widgets: ",
    paste(missing, collapse = ", "),
    call. = FALSE
  )
}

save_widget <- function(widget, filename, height = 360) {
  htmlwidgets::saveWidget(
    widget,
    file = file.path(widget_dir, filename),
    selfcontained = TRUE,
    title = tools::file_path_sans_ext(filename),
    libdir = file.path(widget_dir, "widget_libs")
  )
  message("saved: ", file.path(widget_dir, filename), " height=", height)
}

trend_dates <- seq.Date(as.Date("2026-05-01"), by = "day", length.out = 12)
trend <- data.frame(
  date = rep(trend_dates, 4),
  metric = rep(c("投递量", "面试量", "Offer 数", "到岗数"), each = length(trend_dates)),
  value = c(
    92, 110, 136, 128, 164, 188, 210, 246, 238, 268, 292, 318,
    22, 30, 36, 44, 58, 64, 82, 98, 104, 116, 128, 142,
    8, 10, 14, 16, 20, 24, 28, 31, 34, 38, 42, 44,
    3, 4, 6, 7, 9, 12, 15, 18, 22, 25, 28, 31
  )
)

trend_widget <- plotly::plot_ly(
  trend,
  x = ~date,
  y = ~value,
  color = ~metric,
  colors = c("#2563EB", "#10B981", "#F59E0B", "#8B5CF6"),
  type = "scatter",
  mode = "lines+markers",
  hovertemplate = "%{x}<br>%{fullData.name}: %{y}<extra></extra>"
) |>
  plotly::layout(
    xaxis = list(title = "", rangeslider = list(visible = TRUE)),
    yaxis = list(title = "数量"),
    legend = list(orientation = "h", x = 0, y = 1.12),
    margin = list(l = 42, r = 18, t = 32, b = 20)
  )
save_widget(trend_widget, "recruitment_trend.html")

funnel <- data.frame(
  stage = c("投递", "筛选通过", "初试", "复试", "Offer", "到岗"),
  count = c(12846, 5438, 3126, 1786, 1131, 980),
  rate = c("100%", "42.3%", "57.5%", "57.1%", "63.3%", "86.7%")
)

funnel_widget <- plotly::plot_ly(
  funnel,
  type = "funnel",
  y = ~stage,
  x = ~count,
  text = ~paste0(stage, "<br>人数: ", count, "<br>转化率: ", rate),
  textinfo = "value+percent previous",
  marker = list(color = c("#2563EB", "#3B82F6", "#10B981", "#14B8A6", "#F59E0B", "#8B5CF6")),
  hovertemplate = "%{text}<extra></extra>"
) |>
  plotly::layout(margin = list(l = 20, r = 20, t = 20, b = 20))
save_widget(funnel_widget, "recruitment_funnel.html")

source <- data.frame(
  source = c("宣讲会", "校招计划", "内推", "猎头直聘", "官网投递"),
  percent = c(35.6, 24.3, 20.1, 12.5, 7.5),
  applications = c(4572, 3121, 2581, 1606, 966)
)

source_widget <- plotly::plot_ly(
  source,
  labels = ~source,
  values = ~percent,
  type = "pie",
  hole = 0.58,
  textinfo = "label+percent",
  marker = list(colors = c("#2563EB", "#10B981", "#8B5CF6", "#F59E0B", "#94A3B8")),
  hovertemplate = "%{label}<br>占比: %{value}%<br>投递: %{customdata}<extra></extra>",
  customdata = ~applications
) |>
  plotly::layout(showlegend = TRUE, margin = list(l = 10, r = 10, t = 20, b = 10))
save_widget(source_widget, "source_donut.html")

city <- data.frame(
  city = c("北京", "上海", "深圳", "杭州", "广州", "沈阳"),
  jobs = c(78, 52, 41, 34, 28, 23),
  applications = c(5386, 3596, 2826, 2112, 1642, 1086),
  conversion = c(31.8, 27.4, 22.1, 35.9, 26.8, 25.6)
)
city_widget <- plotly::plot_ly(
  city,
  x = ~city,
  y = ~applications,
  type = "bar",
  marker = list(color = "#2563EB"),
  hovertemplate = "%{x}<br>岗位: %{customdata[0]}<br>投递: %{y}<br>转化率: %{customdata[1]}%<extra></extra>",
  customdata = ~cbind(jobs, conversion)
) |>
  plotly::layout(xaxis = list(title = ""), yaxis = list(title = "投递量"), margin = list(l = 42, r = 16, t = 20, b = 42))
save_widget(city_widget, "city_heatmap.html")

job_table <- data.frame(
  岗位名称 = c("AI Agent 开发工程师", "自动驾驶感知算法工程师", "云原生平台工程师", "数据分析管培生", "供应链计划分析师"),
  城市 = c("北京", "上海", "深圳", "杭州", "沈阳"),
  投递量 = c(1286, 986, 754, 642, 438),
  简历通过率 = c("46.2%", "41.8%", "39.5%", "52.6%", "44.1%"),
  面试转化率 = c("31.8%", "27.4%", "22.1%", "35.9%", "25.6%"),
  Offer接受率 = c("68.4%", "61.5%", "58.3%", "70.2%", "62.7%"),
  到岗率 = c("86.2%", "82.1%", "79.4%", "88.6%", "84.3%"),
  风险状态 = c("正常", "关注", "预警", "优秀", "正常")
)

job_widget <- DT::datatable(
  job_table,
  rownames = FALSE,
  filter = "top",
  options = list(pageLength = 5, dom = "tip", autoWidth = TRUE)
)
save_widget(job_widget, "job_conversion_matrix.html")

quality_table <- data.frame(
  画像指标 = c("本科及以上占比", "专业匹配度", "技能标签命中率", "平均实习经历", "竞赛 / 项目经历占比"),
  当前值 = c("92.1%", "68.4%", "81.2%", "1.8 段", "56.7%"),
  判断 = c("稳定", "轻微预警", "良好", "提升", "可优化")
)
quality_widget <- DT::datatable(
  quality_table,
  rownames = FALSE,
  options = list(pageLength = 5, dom = "t", autoWidth = TRUE)
)
save_widget(quality_widget, "candidate_quality_table.html")

school_rank <- data.frame(
  学校 = c("清华大学", "浙江大学", "北京大学", "上海交通大学", "复旦大学", "东北大学"),
  投递量 = c(256, 198, 186, 162, 128, 96),
  简历通过率 = c("48.6%", "45.1%", "43.7%", "41.9%", "39.8%", "46.3%")
)
school_widget <- DT::datatable(
  school_rank,
  rownames = FALSE,
  options = list(pageLength = 6, dom = "t", autoWidth = TRUE)
)
save_widget(school_widget, "school_rank.html")
