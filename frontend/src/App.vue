<template>
  <div class="app-shell">
    <aside class="app-side">
      <h1 class="app-title">出版物备案审查</h1>
      <nav class="nav-list">
        <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" class="nav-item">
          {{ item.label }}
        </RouterLink>
      </nav>
    </aside>
    <main class="app-main">
      <header class="app-head">
        <span class="head-desc">登记出版物备案信息，审读文稿内容与题材分类，按审读结论决定发行许可。</span>
      </header>
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>

<script setup lang="ts">
const navItems = [{ label: "运营概览", path: "/" }, { label: "出版物登记", path: "/pub_register" }, { label: "内容审读", path: "/content_review" }, { label: "题材复核", path: "/topic_check" }, { label: "书号分配", path: "/isbn_assign" }, { label: "格式检查", path: "/format_review" }, { label: "作者信息", path: "/author_info" }, { label: "版权核实", path: "/copyright_check" }, { label: "勘误备案", path: "/correction_log" }, { label: "样书送检", path: "/print_sample" }, { label: "版本记录", path: "/edition_log" }, { label: "引进版权", path: "/foreign_rights" }, { label: "涉外出口", path: "/abroad_export" }, { label: "审读员调度", path: "/reviewer_mgr" }, { label: "期刊管理", path: "/periodical_log" }, { label: "申诉处理", path: "/appeal_case" }, { label: "年度统计", path: "/year_report" }, { label: "政策告知", path: "/policy_notice" }, { label: "档案封存", path: "/proof_archive" }]
</script>
