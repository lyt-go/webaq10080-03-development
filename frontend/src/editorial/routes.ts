import { MODULE_BY_KEY } from '../data/modules'

export interface Route { source: string; form: string; target: string; action: string; subject: string }
const routes = [
  ['pub_register','书名页','content_review','开始审读','正题与副题'],
  ['content_review','审读批注','correction_log','提交备案','原文与校订'],
  ['topic_check','题材说明','reviewer_mgr','分配稿件','题材与专长'],
  ['isbn_assign','书号凭单','edition_log','发布版本','卷次与书号'],
  ['format_review','版心批样','print_sample','登记送检','版心尺寸'],
  ['author_info','署名授权','pub_register','登记出版物','作者与署名次序'],
  ['copyright_check','许可条目','abroad_export','提交审批','授权地域'],
  ['correction_log','勘误单','edition_log','停印旧版','错页及更正'],
  ['print_sample','样张意见','format_review','退回重排','不合格版面'],
  ['edition_log','版本通告','periodical_log','发行当期','版本与期号'],
  ['foreign_rights','合同选段','copyright_check','核实版权','原作与译作'],
  ['abroad_export','装箱说明','proof_archive','执行封存','目的地与件数'],
  ['reviewer_mgr','派稿笺','content_review','开始审读','审读分工'],
  ['periodical_log','刊期目录','year_report','生成报告','刊期与篇目'],
  ['appeal_case','申诉摘录','topic_check','登记复核','争议与答复'],
  ['year_report','年报附注','proof_archive','执行封存','年度与统计口径'],
  ['policy_notice','政策摘编','topic_check','签发通过','适用条款'],
  ['proof_archive','调档摘记','appeal_case','受理申诉','卷宗与页码'],
  ['pub_register','送审索引','reviewer_mgr','分配稿件','索引词与责任人'],
  ['content_review','引文卡','topic_check','登记复核','引文与页码'],
  ['topic_check','分类标签','policy_notice','传达各处','主题分类'],
  ['isbn_assign','书号补正','pub_register','退回重登','曾用书号'],
  ['format_review','校样批次','correction_log','发布更正','改校位置'],
  ['author_info','笔名表','foreign_rights','登记版权','笔名与本名'],
  ['copyright_check','续签备注','foreign_rights','提交审批','续签例外'],
  ['correction_log','更正声明','periodical_log','暂停发行','撤下篇目'],
  ['print_sample','复印说明','edition_log','召回版本','重印数量'],
  ['edition_log','修订对照','print_sample','签发准印','替换前后'],
  ['foreign_rights','语种清单','abroad_export','登记出口','语种与地区'],
  ['abroad_export','随箱目录','year_report','审核数据','品种与数量'],
  ['reviewer_mgr','签收评语','author_info','核实身份','核对署名'],
  ['periodical_log','合刊题录','isbn_assign','分配书号','合刊卷期'],
  ['appeal_case','核改答复','content_review','驳回修改','采纳理由'],
  ['year_report','统计脚注','policy_notice','标记落实','执行依据'],
  ['policy_notice','条款汇编','copyright_check','登记续签','续签条文'],
  ['proof_archive','馆藏提要','format_review','登记检查','底本版式'],
]
export const ROUTES: Route[] = routes.map(([source, form, target, action, subject]) => {
  if (!MODULE_BY_KEY.get(target)?.actions.includes(action)) throw Error(`材料去向无效 ${form}`)
  return {source, form, target, action, subject}
})
