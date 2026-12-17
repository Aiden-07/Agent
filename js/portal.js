(() => {
    const builtIn = [
        {id:'analyst',name:'经营分析专家',description:'拆解业务指标、分析趋势和异常。',answer:'先确定目标指标和统计口径，再按时间、区域和渠道拆分。对照上一周期，优先检查贡献最大的变化，并用样本数据验证原因。'},
        {id:'writer',name:'文案策划专家',description:'提炼卖点、设计受众和文案结构。',answer:'先确定目标读者和希望他们采取的行动。用一个具体场景开头，给出用户收益和可验证的证据，最后用一句明确的行动指引收尾。'},
        {id:'support',name:'员工服务专家',description:'整理制度、流程和员工服务指引。',answer:'先明确适用人员与时间范围，再确认当前规则及负责部门。将操作按申请、审批和结果查询三步列出。'}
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
        const threadArea = root.querySelector('.portal-thread');
        let active = null;
        let selected = '';
        let accessory = '';
        let pickerType = '专家';
        const experts = () => [...builtIn,...data.experts];
        const current = () => data.threads.find(thread=>thread.id===active);
        const options = {技能:[{id:'bug',name:'提bug',description:'整理问题描述与复现步骤'}],连接器:[{id:'docs',name:'示例文档库',description:'在演示文档中查找资料'}]};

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
            root.querySelector('.portal-selection').innerHTML = expert || accessory
                ? '<button type="button" data-action="picker" aria-label="更换专家">'+escape([expert?.name,accessory].filter(Boolean).join(' · '))+' ⌄</button>' : '';
            threadArea.scrollTop = threadArea.scrollHeight;
        }
        function changeThread(id) {
            active = id;
            selected = current()?.expert || '';
            accessory = '';
            input.value = '';
            picker.hidden = true;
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
            picker.hidden=true;
            if (dialog.open) dialog.close();
            draw();
            input.focus();
        }
        function showPicker(type=pickerType, filter='') {
            pickerType=type;
            const list = (type==='专家'?experts():options[type]).filter(item=>item.name.includes(filter));
            picker.hidden=false;
            picker.innerHTML='<div class="portal-tabs" role="tablist">'+['专家','技能','连接器'].map(name=>
                '<button type="button" role="tab" aria-selected="'+(name===type)+'" data-picker-tab="'+name+'">'+name+'</button>').join('')+'</div>'+
                list.map(item=>'<button type="button" data-option="'+item.id+'">'+escape(item.name)+'<small>'+escape(item.description)+'</small></button>').join('')+
                (list.length?'':'<small>没有找到匹配项</small>');
            picker.querySelectorAll('[data-picker-tab]').forEach(button=>button.onclick=()=>showPicker(button.dataset.pickerTab));
            picker.querySelectorAll('[data-option]').forEach(button=>button.onclick=()=>choose(list.find(item=>item.id===button.dataset.option),type));
        }
        function catalog(tab='我的专家') {
            const tabs=['我的专家','工作区专家','发现','技能','连接器'];
            const entries = tab==='我的专家' ? experts().filter(item=>data.installed.includes(item.id)||data.experts.includes(item))
                : tab==='工作区专家' ? builtIn.slice(0,2) : tab==='发现' ? builtIn : options[tab];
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
            const index=tab ?? (key==='approval'?0:0);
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
            const history=event.target.closest('[data-thread]');
            if (history) {if(dialog.open)dialog.close();changeThread(history.dataset.thread);return}
            const button=event.target.closest('[data-action]');
            if (!button) {
                if (!picker.contains(event.target)&&event.target!==input) picker.hidden=true;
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
            if (action==='picker') {if(picker.hidden)showPicker();else picker.hidden=true}
            if (action==='web') {
                const enabled=button.getAttribute('aria-pressed')!=='true';
                button.setAttribute('aria-pressed',String(enabled));
                button.title=enabled?'已开启 · 演示模式':'开启联网搜索';
            }
            if (action==='command') {accessory='提bug';draw();input.focus()}
            if (action==='notifications') heading('通知','<p>暂无通知</p>');
            if (action==='account') heading('账号菜单','<div class="portal-tabs"><a class="portal-outline" href="#/welcome">返回管理后台</a><a class="portal-outline" href="#/portal-login">切换用户</a></div>');
        });
        root.addEventListener('keydown',event=>{
            if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k') {event.preventDefault();search()}
            if (event.key==='Escape') picker.hidden=true;
        });
        input.addEventListener('input',()=>{
            composer.querySelector('[type=submit]').disabled=!input.value.trim();
            const mention=input.value.match(/(?:^|\s)@([^\s]*)$/);
            if (mention) showPicker('专家',mention[1]);
            else picker.hidden=true;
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
            const reply = expert?.answer || (accessory==='提bug'
                ? '请按问题现象、复现步骤、预期结果和实际结果记录。我可以据此整理缺陷单。'
                : '建议先明确目标和已有信息，再把任务拆成几个可执行步骤。');
            thread.messages.push({user:true,text:question},{name:expert?.name||'通用助理',text:'关于「'+question+'」：'+reply});
            persist();
            input.value='';
            picker.hidden=true;
            composer.querySelector('[type=submit]').disabled=true;
            draw();
            input.focus();
        };
        draw();
    }

    document.addEventListener('view-loaded',({detail:{view}})=>{
        if(view==='portal') mount(document.getElementById('portal'));
        if(view==='portal-login') document.getElementById('portal-login-form').onsubmit=event=>{
            event.preventDefault();
            const data=new FormData(event.currentTarget);
            if(!String(data.get('account')).trim()||!String(data.get('password')).trim()) return;
            sessionStorage.setItem('vagent_portal_user','demo');
            switchView('portal');
        };
    });
})();
