import * as pub_register from './pub_register'
import * as content_review from './content_review'
import * as topic_check from './topic_check'
import * as isbn_assign from './isbn_assign'
import * as format_review from './format_review'
import * as author_info from './author_info'
import * as copyright_check from './copyright_check'
import * as correction_log from './correction_log'
import * as print_sample from './print_sample'
import * as edition_log from './edition_log'
import * as foreign_rights from './foreign_rights'
import * as abroad_export from './abroad_export'
import * as reviewer_mgr from './reviewer_mgr'
import * as periodical_log from './periodical_log'
import * as appeal_case from './appeal_case'
import * as year_report from './year_report'
import * as policy_notice from './policy_notice'
import * as proof_archive from './proof_archive'

const DOMAINS = {
  pub_register,
  content_review,
  topic_check,
  isbn_assign,
  format_review,
  author_info,
  copyright_check,
  correction_log,
  print_sample,
  edition_log,
  foreign_rights,
  abroad_export,
  reviewer_mgr,
  periodical_log,
  appeal_case,
  year_report,
  policy_notice,
  proof_archive,
}

export function domainFor(key: string) {
  const domain = DOMAINS[key as keyof typeof DOMAINS]
  if (!domain) throw new Error(`没有登记名为 ${key} 的本地领域模块`)
  return domain
}
