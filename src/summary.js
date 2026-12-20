/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
const saved=(input.match(/S/g)||[]).length
const failed=(input.match(/F/g)||[]).length
Script.setShortcutOutput('成功保存'+saved+'个文件，失败'+failed+'个')
Script.complete()
