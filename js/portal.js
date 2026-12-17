(() => {
    const builtIn = [
        {id:'writer',name:'公文写作专家',mark:'公',color:'#2f6eff',description:'起草通知、函件和内部公文。',answer:'关于开展内部培训的通知\n\n一、培训对象：各部门相关员工。\n二、培训内容：业务流程与实操答疑。\n三、参加方式：请各部门汇总报名名单，时间和地点以最终通知为准。'},
        {id:'analyst',name:'经营报告专家',mark:'营',color:'#136f93',description:'根据指标生成经营报告。',answer:'一、核心指标\n建议汇总销售额、订单量、客单价，并列出当期与上期口径。\n\n二、异常变化\n按门店和渠道拆分，识别变动最大的项目。\n\n三、行动建议\n对异常门店核查客流、转化率和断货情况，下周跟踪改善结果。'},
        {id:'project',name:'项目周报专家',mark:'周',color:'#6d55c7',description:'提炼项目进展、风险和下周计划。',answer:'一、已完成事项\n整理本周已验收交付和里程碑。\n\n二、风险与阻塞\n记录未关闭风险、影响范围和待确认负责人。\n\n三、下周计划\n优先关闭阻塞，并明确各项计划的交付时间。'},
        {id:'meeting',name:'会议纪要专家',mark:'会',color:'#177e69',description:'整理会议结论和可追踪的待办。',answer:'一、会议结论\n记录已达成共识的事项。\n\n二、行动项\n逐条列出任务、负责人、截止时间。\n\n三、待确认事项\n补充缺失信息，并在下次会议前跟进。'}
    ];
    const commands = [
        {id:'notice',name:'起草通知',expert:'writer',prompt:'请根据员工培训安排，起草一份面向各部门员工的培训通知。'},
        {id:'report',name:'生成经营报告',expert:'analyst',prompt:'请根据门店月度经营数据生成经营报告，包含核心指标、异常变化和行动建议。'},
        {id:'minutes',name:'整理会议纪要',expert:'meeting',prompt:'请整理项目例会纪要，提取会议结论、负责人和截止时间。'}
    ];
    const documents = ['员工培训安排','门店月度经营数据','项目进展记录','项目例会记录'].map((name,index)=>({id:'doc-'+index,name,source:'在线资料'}));
    const menu = [
        {name:'添加资料',icon:'paperclip'},
        {name:'专家',icon:'user'},
        {name:'技能',icon:'wand-magic-sparkles'},
        {name:'连接器',icon:'plug'}
    ];
    const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
        '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[character]);
    const storageKey = 'vagent.portal.demo';
    const empty = () => ({threads:[],experts:[],installed:[],space:[],automation:[],approval:[]});
    function read() {
        try {return {...empty(), ...JSON.parse(localStorage.getItem(storageKey))}}
        catch {return empty()}
    }
    const panels = {
        space: {title:'空间', tabs:['我的文档','我分享的','与我共享'], action:'新建文档',label:'文档标题',empty:'还是空的，新建一篇文档开始吧'},
        automation: {title:'自动化中心', tabs:['我的自动化','运行记录'], action:'新建自动化',label:'任务名称',empty:'暂无自动化任务'},
        approval: {title:'审批', tabs:['待我审批','我发起的','抄送我的'], action:'发起申请',label:'申请事项',empty:'暂无审批记录'}
    };

    function mount(root) {
        const data = read();
        const persist = () => localStorage.setItem(storageKey,JSON.stringify(data));
        const composer = root.querySelector('form');
        const input = composer.querySelector('textarea');
        const picker = root.querySelector('.portal-picker');
        const dialog = root.querySelector('dialog');
        const accountMenu = root.querySelector('#portal-account-menu');
        const accountTrigger = root.querySelector('.portal-account-trigger');
        const threadArea = root.querySelector('.portal-thread');
        let active = null;
        let selected = '';
        let accessory = '';
        let attachments = [];
        let pickerMode = '';
        const plus = composer.querySelector('[data-action=plus]');
        const experts = () => [...builtIn,...data.experts];
        const current = () => data.threads.find(thread=>thread.id===active);
        const options = {技能:commands.map(command=>({...command,description:command.prompt})),连接器:[{id:'docs',name:'演示文档库',description:'浏览和引用工作区示例资料'}]};

        function updateAccount() {
            const name=data.displayName || '演示用户';
            root.querySelectorAll('[data-account-name]').forEach(label=>label.textContent=name);
            root.querySelectorAll('[data-account-avatar]').forEach(avatar=>avatar.textContent=Array.from(name)[0]);
        }
        function setAccountOpen(open,restoreFocus=false) {
            accountMenu.hidden=!open;
            accountTrigger.setAttribute('aria-expanded',String(open));
            if(restoreFocus) accountTrigger.focus();
        }
        function settings() {
            heading('设置','<form><label>门户显示名称<input name="displayName" maxlength="24" required value="'+escape(data.displayName||'演示用户')+'"></label><button class="portal-primary">保存</button></form>');
            dialog.querySelector('form').onsubmit=event=>{
                event.preventDefault();
                const name=new FormData(event.currentTarget).get('displayName').trim();
                if(!name)return;
                data.displayName=name;
                persist();
                updateAccount();
                dialog.close();
            };
        }
        updateAccount();

        function heading(title,body) {
            dialog.innerHTML = '<header><h2>'+escape(title)+'</h2><button type="button" data-close aria-label="关闭">✕</button></header>'+body;
            dialog.querySelector('[data-close]').onclick = () => dialog.close();
            if (!dialog.open) dialog.showModal();
        }
        function draw() {
            const thread = current();
            root.classList.toggle('has-messages',!!thread?.messages.length);
            root.querySelector('.portal-history').innerHTML = data.threads.map(item=>
                '<button type="button" data-thread="'+escape(item.id)+'" aria-current="'+(item.id===active)+'"><span>'+escape(item.title)+'</span></button>'
            ).join('') || '<small>还没有会话</small>';
            threadArea.innerHTML = (thread?.messages || []).map(message=>
                '<article class="portal-message '+(message.user?'user':'reply')+'">'+
                (message.user?'':'<b>'+escape(message.name)+'</b>')+escape(message.text)+'</article>'
            ).join('');
            const expert = experts().find(item=>item.id===selected);
            root.querySelector('.portal-selection').innerHTML = (expert || accessory
                ? '<button type="button" data-action="picker" aria-label="更换专家">'+escape([expert?.name,accessory].filter(Boolean).join(' · '))+' ⌄</button>' : '')
                + attachments.map((file,index)=>'<button type="button" data-remove-file="'+index+'" aria-label="移除 '+escape(file.name)+'">'+escape(file.name)+' ×</button>').join('');
            root.querySelectorAll('[data-shortcut]').forEach(button=>{
                button.setAttribute('aria-pressed',String(button.dataset.shortcut===selected));
            });
            threadArea.scrollTop = threadArea.scrollHeight;
        }
        function changeThread(id) {
            active = id;
            selected = current()?.expert || '';
            accessory = '';
            attachments = [];
            input.value = '';
            closePicker();
            composer.querySelector('[type=submit]').disabled = true;
            draw();
        }
        function choose(item,type) {
            if (type==='专家') {
                selected = item.id;
                const thread = current();
                if (thread) {thread.expert=selected;persist()}
            } else accessory=item.name;
            input.value=input.value.replace(/(?:^|\s)@[\S]*$/,'').trimEnd();
            composer.querySelector('[type=submit]').disabled=!input.value.trim();
            closePicker();
            if (dialog.open) dialog.close();
            draw();
            input.focus();
        }
        function closePicker() {
            picker.hidden=true;
            pickerMode='';
            plus.setAttribute('aria-expanded','false');
        }
        function applyCommand(command) {
            choose(experts().find(expert=>expert.id===command.expert),'专家');
            input.value=command.prompt;
            composer.querySelector('[type=submit]').disabled=false;
            input.focus();
        }
        function addAttachments(files) {
            for (const file of files) {
                if (!attachments.some(item=>item.id===file.id)) attachments.push(file);
            }
            closePicker();
            draw();
            input.focus();
        }
        const filesInput=root.querySelector('.portal-file-input');
        filesInput.onchange=()=>{
            addAttachments([...filesInput.files].map(file=>({id:file.name+':'+file.size+':'+file.lastModified,name:file.name,source:'本地文件'})));
            filesInput.value='';
        };
        function onlineFiles() {
            closePicker();
            heading('选择在线文件','<form><div class="portal-online-files">'+documents.map(file=>
                '<label><input type="checkbox" name="document" value="'+file.id+'"> '+escape(file.name)+'</label>').join('')+
                '</div><button class="portal-primary">添加所选文件</button></form>');
            dialog.querySelector('form').onsubmit=event=>{
                event.preventDefault();
                const ids=new FormData(event.currentTarget).getAll('document');
                dialog.close();
                addAttachments(documents.filter(file=>ids.includes(file.id)));
            };
        }
        function optionRows(type,filter='') {
            const list=(type==='专家'?experts():type==='命令'?commands:options[type]).filter(item=>item.name.includes(filter));
            return list.map(item=>'<button type="button" data-option="'+escape(item.id)+'"><b>'+escape(type==='命令'?'/'+item.name:item.name)+'</b>'
                +(item.description?'<small>'+escape(item.description)+'</small>':'')+'</button>').join('')||
                '<small>没有找到匹配项</small>';
        }
        function bindOptions(container,type) {
            const list=type==='专家'?experts():type==='命令'?commands:options[type];
            container.querySelectorAll('[data-option]').forEach(button=>{
                button.onclick=()=>{
                    const item=list.find(entry=>entry.id===button.dataset.option);
                    if(type==='命令'||type==='技能') applyCommand(item);
                    else choose(item,type);
                };
            });
        }
        function showPicker(type='专家',filter='') {
            pickerMode='quick';
            picker.classList.remove('is-cascade');
            picker.hidden=false;
            plus.setAttribute('aria-expanded','false');
            picker.innerHTML=(type==='命令'?'':'<div class="portal-tabs" role="tablist">'+menu.slice(1).map(({name})=>
                '<button type="button" role="tab" aria-selected="'+(name===type)+'" data-picker-tab="'+name+'">'+name+'</button>').join('')+'</div>')
                +optionRows(type,filter);
            picker.querySelectorAll('[data-picker-tab]').forEach(button=>button.onclick=()=>showPicker(button.dataset.pickerTab));
            bindOptions(picker,type);
        }
        function showCascade() {
            pickerMode='cascade';
            picker.classList.add('is-cascade');
            picker.hidden=false;
            plus.setAttribute('aria-expanded','true');
            picker.innerHTML='<div class="portal-cascade-list">'+menu.map(({name,icon})=>
                '<button type="button" data-category="'+name+'" aria-expanded="false"><i class="fa-solid fa-'+icon+'" aria-hidden="true"></i><span>'+name+'</span><i class="fa-solid fa-angle-right" aria-hidden="true"></i></button>').join('')
                +'</div><div class="portal-submenu" hidden></div>';
            const submenu=picker.querySelector('.portal-submenu');
            const categories=[...picker.querySelectorAll('[data-category]')];
            function expand(button,focus=false) {
                const name=button.dataset.category;
                categories.forEach(item=>item.setAttribute('aria-expanded',String(item===button)));
                submenu.hidden=false;
                if(name==='添加资料') {
                    submenu.innerHTML='<button type="button" data-local><i class="fa-solid fa-paperclip" aria-hidden="true"></i> 上传本地文件</button><button type="button" data-online><i class="fa-regular fa-folder" aria-hidden="true"></i> 选择在线文件</button>';
                    submenu.querySelector('[data-local]').onclick=()=>{closePicker();filesInput.click()};
                    submenu.querySelector('[data-online]').onclick=onlineFiles;
                } else {
                    submenu.innerHTML=optionRows(name);
                    bindOptions(submenu,name);
                }
                if(focus) submenu.querySelector('button')?.focus();
            }
            categories.forEach(button=>{
                button.onpointerenter=()=>expand(button);
                button.onclick=()=>expand(button);
                button.onkeydown=event=>{
                    if(event.key==='ArrowRight') {event.preventDefault();expand(button,true)}
                };
            });
            submenu.onkeydown=event=>{
                if(event.key==='ArrowLeft') {
                    event.preventDefault();
                    categories.find(button=>button.getAttribute('aria-expanded')==='true')?.focus();
                    submenu.hidden=true;
                }
            };
        }
        function catalog(tab='我的专家') {
            const tabs=['我的专家','工作区专家','发现','技能','连接器'];
            const entries = tab==='我的专家' ? experts().filter(item=>data.installed.includes(item.id)||data.experts.includes(item))
                : tab==='工作区专家' ? builtIn : tab==='发现' ? builtIn : options[tab];
            heading('专家 · 技能 · 连接器',
                '<p>选择专家后，会话将以该专家身份回答。</p><div class="portal-tabs"><button type="button" data-create>对话式创建我的专家</button><button type="button" data-advanced>高级模式</button></div>'+
                '<div class="portal-tabs" role="tablist">'+tabs.map(name=>'<button role="tab" type="button" data-tab="'+name+'" aria-selected="'+(name===tab)+'">'+name+'</button>').join('')+'</div>'+
                '<small>'+entries.length+' 个结果</small>'+entries.map(item=>'<div class="portal-card"><div><b>'+escape(item.name)+'</b><small>'+escape(item.description)+'</small></div>'+
                    (tab==='发现'&&!data.installed.includes(item.id)?'<button type="button" data-install="'+item.id+'">安装</button>':'<button type="button" data-choose="'+item.id+'">在对话中使用</button>')+'</div>').join('')+
                (entries.length?'':'<p>这里还没有专家。可从「发现」安装，或创建自己的专家。</p>'));
            dialog.querySelectorAll('[data-tab]').forEach(button=>button.onclick=()=>catalog(button.dataset.tab));
            dialog.querySelector('[data-create]').onclick=()=>createExpert(false);
            dialog.querySelector('[data-advanced]').onclick=()=>createExpert(true);
            dialog.querySelectorAll('[data-install]').forEach(button=>button.onclick=()=>{data.installed.push(button.dataset.install);persist();catalog(tab)});
            dialog.querySelectorAll('[data-choose]').forEach(button=>button.onclick=()=>choose(entries.find(item=>item.id===button.dataset.choose),options[tab]?tab:'专家'));
        }
        function createExpert(advanced) {
            heading(advanced?'高级模式':'对话式创建我的专家',
                '<form><label>专家名称<input name="name" required></label><label>'+ (advanced?'角色说明':'描述你想创建的专家')+
                '<textarea name="description" required></textarea></label><button class="portal-primary">创建专家</button></form>');
            dialog.querySelector('form').onsubmit=event=>{
                event.preventDefault();
                const form=new FormData(event.currentTarget);
                const name=form.get('name').trim(),description=form.get('description').trim();
                if (!name||!description) return;
                data.experts.push({id:crypto.randomUUID(),name,description,answer:'我会按这个角色说明处理：'+description});
                persist();
                catalog();
            };
        }
        function localPanel(key,tab) {
            const config=panels[key];
            const index=tab ?? 0;
            const records = index===(key==='approval'?1:0) ? data[key] : [];
            heading(config.title,
                '<div class="portal-tabs" role="tablist">'+config.tabs.map((name,i)=>'<button type="button" role="tab" data-index="'+i+'" aria-selected="'+(i===index)+'">'+name+'</button>').join('')+'</div>'+
                '<button type="button" class="portal-primary" data-add>'+config.action+'</button>'+
                records.map(record=>'<div class="portal-card"><b>'+escape(record.title)+'</b><span>'+escape(record.status)+'</span></div>').join('')+
                (records.length?'':'<p>'+config.empty+'</p>'));
            dialog.querySelectorAll('[data-index]').forEach(button=>button.onclick=()=>localPanel(key,Number(button.dataset.index)));
            dialog.querySelector('[data-add]').onclick=()=>{
                heading(config.action,'<form><label>'+config.label+'<input required name="title"></label><button class="portal-primary">保存</button></form>');
                dialog.querySelector('form').onsubmit=event=>{
                    event.preventDefault();
                    const title=new FormData(event.currentTarget).get('title').trim();
                    if(!title)return;
                    data[key].unshift({title,status:key==='approval'?'待审批':key==='automation'?'草稿':'已创建'});
                    persist();
                    localPanel(key,key==='approval'?1:0);
                };
            };
        }
        function search() {
            heading('搜索会话','<label>搜索会话<input type="search" placeholder="按标题或消息内容搜索"></label><div class="portal-results"></div>');
            const field=dialog.querySelector('input');
            function results() {
                const query=field.value.trim().toLowerCase();
                dialog.querySelector('.portal-results').innerHTML=data.threads.filter(thread=>
                    [thread.title,...thread.messages.map(message=>message.text)].some(text=>text.toLowerCase().includes(query))
                ).map(thread=>'<button type="button" data-thread="'+escape(thread.id)+'">'+escape(thread.title)+'</button>').join('')||'<p>没有匹配的会话</p>';
            }
            field.oninput=results;
            results();
            field.focus();
        }

        root.addEventListener('click',event=>{
            if (!event.target.closest('.portal-account-trigger, #portal-account-menu')) setAccountOpen(false);
            const history=event.target.closest('[data-thread]');
            if (history) {if(dialog.open)dialog.close();changeThread(history.dataset.thread);return}
            const remove=event.target.closest('[data-remove-file]');
            if(remove) {attachments.splice(Number(remove.dataset.removeFile),1);draw();return}
            const shortcut=event.target.closest('[data-shortcut]');
            if(shortcut) {choose(experts().find(item=>item.id===shortcut.dataset.shortcut),'专家');return}
            const command=event.target.closest('[data-command]');
            if(command) {applyCommand(commands.find(item=>item.id===command.dataset.command));return}
            const button=event.target.closest('[data-action]');
            if (!button) {
                if (!picker.contains(event.target)&&event.target!==input) closePicker();
                return;
            }
            const action=button.dataset.action;
            if (action==='new') {changeThread(null);input.focus()}
            if (action==='collapse') {
                const collapsed=root.classList.toggle('collapsed');
                button.setAttribute('aria-label',collapsed?'展开侧边栏':'折叠侧边栏');
            }
            if (action==='search') search();
            if (action==='catalog') catalog();
            if (panels[action]) localPanel(action);
            if (action==='assistant') catalog('工作区专家');
            if (action==='picker') {if(pickerMode==='quick')closePicker();else showPicker()}
            if (action==='plus') {if(pickerMode==='cascade')closePicker();else showCascade()}
            if (action==='web') {
                const enabled=button.getAttribute('aria-pressed')!=='true';
                button.setAttribute('aria-pressed',String(enabled));
                button.title=enabled?'已开启 · 演示模式':'开启联网搜索';
            }
            if (action==='discover') catalog('发现');
            if (action==='notifications') heading('通知','<p>暂无通知</p>');
            if (action==='account') setAccountOpen(accountMenu.hidden);
            if (action==='account-settings') {setAccountOpen(false);settings()}
            if (action==='account-credits') {
                setAccountOpen(false);
                const count=data.threads.reduce((total,thread)=>total+thread.messages.filter(message=>message.user).length,0);
                heading('我的积分','<div class="portal-card"><span>积分用量</span><b>不限额</b></div><div class="portal-card"><span>本浏览器演示发问</span><b>'+count+' 次</b></div>');
            }
            if (action==='account-admin') {setAccountOpen(false);switchView(checkAuth()?'welcome':'login')}
            if (action==='account-logout') {
                setAccountOpen(false);
                sessionStorage.removeItem('vagent_portal_user');
                sessionStorage.setItem('vagent_portal_signed_out','1');
                switchView('portal-login');
            }
        });
        root.addEventListener('keydown',event=>{
            if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k') {event.preventDefault();search()}
            if (event.key==='Escape'&&!accountMenu.hidden) {
                setAccountOpen(false,true);
                return;
            }
            if (event.key==='Escape'&&!picker.hidden) {
                const returnToPlus=pickerMode==='cascade' && picker.contains(document.activeElement);
                closePicker();
                if(returnToPlus)plus.focus();
            }
        });
        input.addEventListener('input',()=>{
            composer.querySelector('[type=submit]').disabled=!input.value.trim();
            const mention=input.value.match(/(?:^|\s)@([^\s]*)$/);
            if (mention) showPicker('专家',mention[1]);
            else {
                const command=input.value.match(/^\/([^\s]*)$/);
                if(command) showPicker('命令',command[1]);
                else closePicker();
            }
        });
        input.addEventListener('keydown',event=>{
            if (event.key==='Enter'&&!event.shiftKey&&!event.isComposing) {
                event.preventDefault();
                if (!picker.hidden) picker.querySelector('[data-option]')?.click();
                else composer.requestSubmit();
            }
        });
        composer.onsubmit=event=>{
            event.preventDefault();
            const question=input.value.trim();
            if (!question) return;
            let thread=current();
            if (!thread) {
                thread={id:crypto.randomUUID(),title:question.slice(0,30),messages:[],expert:selected};
                active=thread.id;
                data.threads.unshift(thread);
            }
            const expert=experts().find(item=>item.id===selected);
            const salesReport='一、核心指标\n本月销售额 128 万元，环比增长 6.7%，订单 8,240 单，客单价约 155 元。\n\n二、异常变化\n东区门店销售额增长 12%，西区下滑 4%。优先核查西区重点门店的客流与转化。\n\n三、行动建议\n运营团队本周检查西区缺货与陈列情况，下周复盘进店转化率。';
            const hasSalesDocument=attachments.some(file=>file.id==='doc-1');
            const reply=expert?.id==='analyst'&&hasSalesDocument ? salesReport
                : expert?.answer||'建议先明确目标和已有信息，再把任务拆成几个可执行步骤。';
            const names=attachments.map(file=>file.name);
            thread.messages.push({user:true,text:question+(names.length?'\n资料：'+names.join('、'):'')},
                {name:expert?.name||'通用助理',text:reply});
            attachments=[];
            persist();
            input.value='';
            closePicker();
            composer.querySelector('[type=submit]').disabled=true;
            draw();
            input.focus();
        };
        root.querySelector('.portal-experts').innerHTML=builtIn.map(expert=>
            '<button type="button" data-shortcut="'+expert.id+'"><span class="portal-expert-avatar" style="--avatar-color:'+expert.color+'">'+expert.mark+'</span><span>'+expert.name+'</span></button>').join('')
            +'<button type="button" data-action="discover"><span class="portal-expert-avatar more">···</span><span>更多专家</span></button>';
        root.querySelector('.portal-command-list').innerHTML=commands.map(command=>
            '<button type="button" data-command="'+command.id+'"><small>工作区</small><b>/'+command.name+'</b><span>'+escape(command.prompt)+'</span></button>').join('');
        draw();
    }

    document.addEventListener('view-loaded',({detail:{view}})=>{
        if(view==='portal') mount(document.getElementById('portal'));
        if(view==='portal-login') document.getElementById('portal-login-form').onsubmit=event=>{
            event.preventDefault();
            const data=new FormData(event.currentTarget);
            if(!String(data.get('account')).trim()||!String(data.get('password')).trim()) return;
            sessionStorage.setItem('vagent_portal_user','demo');
            sessionStorage.removeItem('vagent_portal_signed_out');
            switchView('portal');
        };
    });
})();
