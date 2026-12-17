(() => {
    const catalog = {
        terms: ['术语管理','新建术语','标准词|同义词 / 别名|分类|说明|状态','成交额|销售额、GMV|销售|订单成交金额合计|启用','客单价|平均订单金额|销售|每笔订单的平均成交额|启用'],
        metrics: ['指标管理','新建指标','标准名|别名|公式|单位|负责人|版本|状态','成交额|销售额|SUM(order_amount)|元|演示管理员|v1|启用','客单价|平均订单金额|SUM(order_amount) / COUNT(order_id)|元|演示管理员|v1|启用'],
        experts: ['专家管理','新建工作区专家','专家名称|归属|来源|场景|简介|挂载能力|上架','销售分析专家|工作区|自建|经营分析|解读销售指标与趋势|问数|上架','政策问答专家|工作区|自建|员工服务|检索并解释制度条款|知识库|上架'],
        teams: ['专家团管理','新建专家团','专家团名称|成员|场景','经营分析组|销售分析专家|经营分析'],
        approvals: ['审批中心','发起申请','审批单|场景|申请人|当前节点|提交时间|处理时限|状态','销售数据使用申请|数据权限|演示成员|我审批|2026-12-16|24 小时|待审批','知识库发布申请|资源发布|我|发布审批|2026-12-15|48 小时|已通过','经营日报授权|应用授权|演示成员|抄送我|2026-12-15|24 小时|已通过'],
        semantic: ['语义层','新增字段','字段|类型|业务名|语义类型|语义描述|所属表','order_amount|decimal|成交金额|度量|已成交订单的金额|sales_orders','order_date|date|成交日期|时间|订单成交日期|sales_orders'],
        bindings: ['指标绑定','绑定指标','指标|来源表|字段','成交额|sales_orders|order_amount'],
        joins: ['表关联','新建关联','主表|主键|关联表|关联字段','sales_orders|customer_id|customers|id'],
        members: ['列画像与成员值','新增成员值','字段|成员值|显示名','region|east|华东'],
        recall: ['召回测试','新增测试','问题|候选字段|匹配指标','本月成交金额是多少|order_amount|成交额'],
        domains: ['业务域管理','新建业务域','业务域|标识|说明|关联数据源','销售经营|sales|订单、客户与销售指标|销售分析库'],
        'time-rules': ['时间规则','新建规则','时间表达|粒度|规则说明','本月|月|本月首日至今天','近七天|日|含今天的最近七个自然日'],
        templates: ['问题模板库','新建模板','问题模板|业务域|参数','比较两个地区的成交额|销售经营|地区、日期范围'],
        examples: ['示例库','新建示例','示例问题|业务域|参考 SQL','各地区成交额是多少|销售经营|SELECT region, SUM(order_amount) FROM sales_orders GROUP BY region'],
        releases: ['构建与发布','新建构建','版本|业务域|说明|状态','v1.1|销售经营|更新成交额指标口径|待发布','v1.0|销售经营|首次发布|已发布'],
        badcases: ['Badcase 池','记录问题','问题|问题类型|修正说明|状态','上月销售额是多少|时间理解|按自然月计算|待处理'],
        cache: ['可信缓存','新建缓存','问题|数据源|语义版本|参考查询|状态','本月各区域销售额|销售分析库|v1.0|按销售区域汇总成交额|启用']
    };
    const children = {teams:'experts',bindings:'semantic',joins:'semantic',members:'semantic',recall:'semantic'};
    const names = { welcome:'欢迎页', dashboard:'数据概览', ...Object.fromEntries(Object.entries(catalog).map(([id,c])=>[id,c[0]])) };
    for(const [id,title] of Object.entries(names)) routes[id]={title,file:'views/platform.html'};
    const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const split = text => text.split('|');
    function records(id){
        const saved=localStorage.getItem('platform.records.'+id);
        return saved ? JSON.parse(saved) : catalog[id].slice(3).map((text,index)=>({id:String(index),values:split(text)}));
    }
    function save(id,row){
        const rows=records(id);
        const index=rows.findIndex(r=>r.id===row.id);
        if(index<0) rows.unshift(row); else rows[index]=row;
        localStorage.setItem('platform.records.'+id,JSON.stringify(rows));
    }
    function editor(root,id,row,readOnly,refresh){
        const [title,action,columns]=catalog[id];
        const dialog=document.createElement('dialog');
        const approval = id === 'approvals';
        const labels = split(columns);
        const initial = row?.values ?? (approval
            ? ['', '数据权限', '我', '等待受理', new Date().toLocaleDateString('sv-SE'), '24 小时', '待审批']
            : []);
        const options = {
            分类: ['销售', '财务', '通用'], 状态: ['启用', '停用'],
            归属: ['工作区', '平台'], 来源: ['自建', '导入'], 上架: ['上架', '下架'],
            挂载能力: ['知识库', '问数', '工作流', 'MCP'],
            场景: approval ? ['数据权限', '资源发布', '应用授权'] : []
        };
        const formFields = labels.map((label, index) => {
            if (approval && !readOnly && index > 1) return '';
            const value = initial[index] ?? '';
            let control;
            if (readOnly) {
                control = '<output>' + escape(value || '—') + '</output>';
            } else if (options[label]?.length) {
                const choices = [...new Set([...options[label], ...value.split('、').filter(Boolean)])];
                const multiple = label === '挂载能力';
                control = '<select required data-field="' + index + '"' + (multiple ? ' multiple' : '') + '>'
                    + choices.map(choice => '<option' + (value.split('、').includes(choice) ? ' selected' : '') + '>' + escape(choice) + '</option>').join('')
                    + '</select>';
            } else {
                const required = index === 0 ? ' required' : '';
                const attr = ' data-field="' + index + '"' + required;
                control = ['说明', '简介', '公式', '参考 SQL'].includes(label)
                    ? '<textarea' + attr + '>' + escape(value) + '</textarea>'
                    : '<input' + attr + ' value="' + escape(value) + '">';
            }
            return '<label>' + escape(label) + control + '</label>';
        }).join('');
        dialog.innerHTML = '<form><h3>' + escape(row ? title + (readOnly ? '详情' : ' · 编辑') : action) + '</h3>'
            + formFields + '<footer><button type="button">关闭</button>'
            + (readOnly ? '' : '<button class="primary">' + (approval ? '提交申请' : '保存') + '</button>') + '</footer></form>';
        root.append(dialog);
        dialog.querySelector('button').onclick=()=>dialog.close();
        dialog.onclose=()=>dialog.remove();
        dialog.querySelector('form').onsubmit=e=>{
            e.preventDefault();
            const values = labels.map((_,index) => initial[index] ?? '');
            for (const input of dialog.querySelectorAll('[data-field]')) {
                values[input.dataset.field] = input.multiple
                    ? [...input.selectedOptions].map(option => option.value).join('、') : input.value.trim();
            }
            if (!values[0]) return;
            save(id,{id:row?.id??crypto.randomUUID(),values,updatedAt:new Date().toLocaleString('zh-CN'),updatedBy:'演示管理员'});
            dialog.close();
            refresh();
        };
        dialog.showModal();
    }
    function list(root,id){
        const [title,action,columns]=catalog[id];
        const fields=split(columns);
        const tabs=id==='approvals'?['待我审批','我发起的','抄送我的','全部审批']:[];
        const family=children[id]||id;
        const siblings=family==='semantic'?['semantic','bindings','joins','members','recall']:family==='experts'?['experts','teams']:[];
        const auditFields = id === 'terms' ? ['更新人', '更新时间'] : id === 'metrics' ? ['更新时间'] : [];
        const bulkEnabled = id === 'experts' || id === 'approvals';
        let tab=0;
        root.innerHTML='<h2>'+title+'</h2><div class="tabs">'+siblings.map(key=>'<button data-view="'+key+'" class="'+(key===id?'selected':'')+'">'+(key==='semantic'?'字段语义':names[key])+'</button>').join('')+tabs.map((name,i)=>'<button data-tab="'+i+'">'+name+'</button>').join('')+'</div><div class="panel"><form class="tools"><input type="search" aria-label="关键词" placeholder="搜索'+fields[0]+'"><select aria-label="筛选条件"></select><button>查询</button><button type="reset">重置</button><button type="button" class="primary create">'+action+'</button></form><table><thead><tr>'+fields.concat(auditFields,'操作').map(f=>'<th>'+f+'</th>').join('')+'</tr></thead><tbody></tbody></table><small></small></div>';
        const form=root.querySelector('form'),filter=form.querySelector('select'),search=form.querySelector('input');
        const col=id==='approvals'?5:id==='experts'?1:fields.length-1;
        const stateFilter = document.createElement('select');
        if (id === 'experts') {
            stateFilter.setAttribute('aria-label','上架状态');
            stateFilter.innerHTML = '<option value="">全部状态</option><option>上架</option><option>下架</option>';
            filter.after(stateFilter);
        }
        const batch = document.createElement('div');
        batch.className = 'tools';
        if (bulkEnabled) {
            form.after(batch);
            root.querySelector('thead tr').insertAdjacentHTML('afterbegin','<th scope="col">选择</th>');
        }
        function render(){
            const all=records(id),previous=filter.value;
            filter.innerHTML='<option value="">全部'+fields[col]+'</option>'+Array.from(new Set(all.map(r=>r.values[col]))).map(v=>'<option>'+escape(v)+'</option>').join('');
            filter.value=previous;
            const rows=all.filter(({values:v})=>(!stateFilter.value||v[6]===stateFilter.value)&&(!filter.value||v[col]===filter.value)&&v.join(' ').toLowerCase().includes(search.value.trim().toLowerCase())&&(id!=='approvals'||[v[3]==='我审批'&&v[6]==='待审批',v[2]==='我',v[3]==='抄送我',true][tab]));
            root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.tab)===tab));
            const body=root.querySelector('tbody');
            const isPending = row => row.values[3] === '我审批' && row.values[6] === '待审批';
            body.innerHTML = rows.map(row => {
                const selectable = id === 'experts' || isPending(row);
                const checkbox = bulkEnabled ? '<td>' + (selectable
                    ? '<input type="checkbox" aria-label="选择 ' + escape(row.values[0]) + '">' : '') + '</td>' : '';
                const audit = auditFields.map(field => field === '更新人' ? row.updatedBy : row.updatedAt);
                return '<tr>' + checkbox + [...row.values, ...audit].map(value => '<td>' + escape(value || '—') + '</td>').join('') + '<td></td></tr>';
            }).join('') || '<tr><td colspan="' + (fields.length+auditFields.length+1+Number(bulkEnabled)) + '">暂无符合条件的记录</td></tr>';
            if (bulkEnabled) {
                const actions = id === 'experts' ? [['批量上架','上架'],['批量下架','下架']]
                    : [['批量通过','已通过'],['批量驳回','已驳回']];
                const selected = () => rows.filter((row,index)=>body.rows[index].querySelector('input:checked'));
                batch.replaceChildren();
                for (const [label,status] of actions) {
                    const button = document.createElement('button');
                    button.textContent = label;
                    button.disabled = true;
                    button.onclick = () => {
                        selected().forEach(row => save(id,{...row,values:row.values.slice(0,-1).concat(status)}));
                        render();
                    };
                    batch.append(button);
                }
                body.onchange = () => [...batch.children].forEach(button => { button.disabled = !selected().length });
            }
            rows.forEach((row,i)=>{
                const cell=body.rows[i].lastElementChild;
                function button(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;cell.append(b)}
                button('详情',()=>editor(root,id,row,true,render));
                const change=status=>{const values=row.values.slice();values[values.length-1]=status;save(id,{...row,values});render()};
                if(id==='approvals'){
                    if(row.values[3]==='我审批'&&row.values[6]==='待审批'){button('通过',()=>change('已通过'));button('驳回',()=>change('已驳回'))}
                }else{
                    button('编辑',()=>editor(root,id,row,false,render));
                    if(id==='releases'&&row.values.at(-1)==='待发布')button('发布',()=>change('已发布'));
                    if(id==='badcases'&&row.values.at(-1)==='待处理')button('标记已处理',()=>change('已处理'));
                    if(id==='experts')button(row.values.at(-1)==='上架'?'下架':'上架',()=>change(row.values.at(-1)==='上架'?'下架':'上架'));
                }
            });
            root.querySelector('small').textContent='共 '+rows.length+' 条';
        }
        if(id==='terms'||id==='metrics'){
            const file=document.createElement('input');
            file.type='file';file.accept='.xlsx,.xls,.csv';file.hidden=true;
            form.append(file);
            const button=(label,handler)=>{
                const b=document.createElement('button');
                b.type='button';b.textContent=label;b.onclick=handler;
                form.insertBefore(b,form.querySelector('.create'));
            };
            button('导出',()=>{
                const sheet=XLSX.utils.aoa_to_sheet([fields,...records(id).map(row=>row.values)]);
                const book=XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(book,sheet,title);
                XLSX.writeFile(book,title+'.xlsx');
            });
            button('导入',()=>file.click());
            file.onchange=async()=>{
                if(!file.files.length)return;
                try{
                    const book=XLSX.read(await file.files[0].arrayBuffer(),{type:'array'});
                    const [headers,...rows]=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{header:1,defval:'',raw:false});
                    const indices=fields.map(f=>headers?.indexOf(f)??-1);
                    if(indices.includes(-1))throw Error('请使用导出文件中的列名');
                    const imported=rows.filter(row=>String(row[indices[0]]).trim()).map(row=>({id:crypto.randomUUID(),values:indices.map(i=>String(row[i]??''))}));
                    localStorage.setItem('platform.records.'+id,JSON.stringify([...imported,...records(id)]));render();
                }catch(error){window.showToast?.('导入失败：'+error.message,'error')}
                file.value='';
            };
        }
        form.onsubmit=e=>{e.preventDefault();render()};form.onreset=()=>{stateFilter.value='';setTimeout(render,0)};
        form.querySelector('.create').onclick=()=>editor(root,id,null,false,()=>{if(id==='approvals')tab=1;search.value='';filter.value='';render()});
        root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>switchView(b.dataset.view));
        root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=Number(b.dataset.tab);render()});
        render();
    }
    document.addEventListener('view-loaded',({detail:{view}})=>{
        const root=document.getElementById('platform-page');
        document.querySelectorAll('[data-platform-link]').forEach(a=>{
            if(a.dataset.platformLink===(children[view]||view)){a.setAttribute('aria-current','page');const d=a.closest('details');if(d)d.open=true}
            else a.removeAttribute('aria-current');
        });
        const parents={terms:'数据与知识资产 / 语义资产',metrics:'数据与知识资产 / 语义资产',experts:'构建',teams:'构建 / 专家管理','data-source':'数据与知识资产',releases:'智能问数',badcases:'智能问数',cache:'智能问数'};
        for(const k of ['semantic','domains','time-rules','templates','examples','bindings','joins','members','recall'])parents[k]='智能问数 / 语义配置';
        const heading=document.getElementById('page-title');
        heading.dataset.parent=parents[view]||'';
        if(!root)return;
        if(view==='welcome'){
            let user;try{user=JSON.parse(localStorage.getItem('vagent_user'))}catch{}
            const hour=new Date().getHours();
            root.innerHTML='<div class="platform-welcome"><h2>'+escape(user?.name||'演示用户')+'， <strong>'+(hour<11?'上午好':hour<14?'中午好':hour<18?'下午好':'晚上好')+'！</strong></h2><p>欢迎使用智能助手系统，开启高效智能的每一天</p></div>';
            document.getElementById('page-title').textContent='';
        }else if(view==='dashboard') overview(root);
        else if(view==='semantic'||view==='recall') semanticWorkspace(root,view);
        else if(catalog[view])list(root,view);
    });
    function semanticWorkspace(root, view) {
        const metadata = ['字段','类型','可空','字段注释','业务名','语义类型','语义描述 (喂给 text2sql)','枚举映射','密级/类别'];
        const available = {
            sales_orders: [['order_amount','decimal','成交金额','度量','已成交订单的金额','sales_orders'],['order_date','date','成交日期','时间','订单成交日期','sales_orders']],
            customers: [['id','bigint','客户编号','维度','客户唯一编号','customers'],['region','varchar','区域','维度','客户所属区域','customers']]
        };
        const tabs = ['semantic','bindings','joins','members','recall'];
        let selected = records('semantic')[0]?.values[5] ?? '';
        const table = (headers, rows) => '<table><thead><tr>' + headers.map(text=>'<th>'+escape(text)+'</th>').join('')
            + '</tr></thead><tbody>' + rows.map(cells=>'<tr>'+cells.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
        function open(title, content, submit, label='保存') {
            const dialog = document.createElement('dialog');
            dialog.innerHTML = '<form><h3>'+title+'</h3>'+content+'<footer><button type="button">关闭</button>'
                + (submit ? '<button class="primary">'+label+'</button>' : '')+'</footer></form>';
            root.append(dialog);
            dialog.querySelector('button').onclick = () => dialog.close();
            dialog.onclose = () => dialog.remove();
            dialog.querySelector('form').onsubmit = event => {
                event.preventDefault();
                submit?.(new FormData(event.currentTarget));
                dialog.close();
                render();
            };
            dialog.showModal();
        }
        function edit(rows, title) {
            const editable = [[2,'业务名'],[3,'语义类型'],[4,'语义描述'],[6,'可空'],[7,'字段注释'],[8,'枚举映射'],[9,'密级/类别']];
            const content = rows.map(row=>'<fieldset><legend>'+escape(row.values[0])+'</legend>'+editable.map(([index,label])=>{
                const value = row.values[index] ?? (index===6?'否':'');
                return '<label>'+label+'<input name="'+escape(row.id)+':'+index+'" value="'+escape(value)+'"></label>';
            }).join('')+'</fieldset>').join('');
            open(title, content, form => rows.forEach(row => {
                const values = [...row.values];
                for (const [index] of editable) values[index] = String(form.get(row.id+':'+index));
                save('semantic',{...row, values});
            }));
        }
        function render() {
            const all = records('semantic');
            const tables = [...new Set(all.map(row=>row.values[5]))];
            const rows = all.filter(row=>row.values[5]===selected);
            root.innerHTML = '<h2>语义层</h2><div class="tabs">'+tabs.map(key=>'<button data-target="'+key+'" class="'+(key===view?'selected':'')+'">'+(key==='semantic'?'字段语义':names[key])+'</button>').join('')+'</div>';
            root.querySelectorAll('[data-target]').forEach(button=>button.onclick=()=>switchView(button.dataset.target));
            if (view==='recall') {
                root.insertAdjacentHTML('beforeend','<section class="panel"><form class="tools"><input name="question" required aria-label="测试问题" placeholder="例如：本月成交金额是多少？"><button class="primary">开始测试</button></form><div aria-live="polite"></div></section>');
                root.querySelector('form').onsubmit = event => {
                    event.preventDefault();
                    const question = event.currentTarget.elements.question.value.trim().toLowerCase();
                    const matches = all.filter(({values})=>[values[0],values[2]].some(term=>term && question.includes(term.toLowerCase())));
                    root.querySelector('[aria-live]').innerHTML = matches.length
                        ? table(['所属表','候选字段','业务名'],matches.map(({values})=>[values[5],values[0],values[2]].map(escape)))
                        : '<p>未召回匹配字段</p>';
                };
                return;
            }
            root.insertAdjacentHTML('beforeend','<div class="semantic-layout"><aside class="panel"><div class="tools"><button data-import>导入表</button></div><div class="semantic-tables">'+tables.map((name,index)=>'<button data-table="'+index+'" class="'+(name===selected?'selected':'')+'">'+escape(name)+'</button>').join('')+'</div><small>共 '+tables.length+' 个表 / 视图</small></aside><section class="panel"><h3>'+escape(selected||'请选择左侧的表')+'</h3><div class="tools"><button data-batch>批量编辑字段</button><button data-preview>数据预览</button><button data-draft>AI 生成草稿</button></div>'+table([...metadata,'操作'],rows.map(({values:v},index)=>[v[0],v[1],v[6]??'否',v[7],v[2],v[3],v[4],v[8],v[9]].map(value=>escape(value||'—')).concat('<button data-edit="'+index+'">编辑</button>')) )+'</section></div>');
            root.querySelectorAll('[data-table]').forEach(button=>button.onclick=()=>{selected=tables[button.dataset.table];render()});
            root.querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>edit([rows[button.dataset.edit]],'编辑字段'));
            root.querySelector('[data-import]').onclick=()=>{
                const candidates=Object.keys(available).filter(name=>!tables.includes(name));
                open('导入表',candidates.length?'<label>销售分析库<select name="table">'+candidates.map(name=>'<option>'+name+'</option>').join('')+'</select></label>':'<p>可用表均已导入。</p>',candidates.length?form=>{
                    selected=String(form.get('table'));
                    available[selected].forEach(values=>save('semantic',{id:crypto.randomUUID(),values}));
                }:null,'导入');
            };
            root.querySelector('[data-batch]').onclick=()=>{if(rows.length)edit(rows,'批量编辑字段')};
            root.querySelector('[data-preview]').onclick=()=>{
                if (!rows.length) return;
                const sample = selected==='customers' ? [['1001','华东'],['1002','华北']] : [['239.00','2026-12-12'],['560.00','2026-12-13']];
                const schema = available[selected]?.map(values=>values[0]) || [];
                open('数据预览','<p>示例数据 · '+escape(selected)+'</p>'+table(rows.map(row=>row.values[0]),sample.map(record=>rows.map(row=>escape(record[schema.indexOf(row.values[0])]??'—')))));
            };
            root.querySelector('[data-draft]').onclick=()=>{
                if (!rows.length) return;
                const drafts=rows.map(row=>{
                    const values=[...row.values];
                    values[4]=values[4]||'用于分析'+(values[2]||values[0]);
                    return {...row, values};
                });
                edit(drafts,'AI 生成草稿 · 本地示例');
            };
        }
        render();
    }
    function overview(root){
        const apps=['销售助手','员工问答','经营日报'],users=['我','演示成员'],questions=['本月各地区销售额是多少','如何申请年假','最近七天订单增长多少'];
        const data=Array.from({length:95},(_,i)=>({days:Math.floor(i/3.2),app:apps[i%3],type:i%3===2?'工作流':'智能体',user:users[i%2],model:i%3?'对话模型':'推理模型',tokens:410+(i*713)%8100,ok:i%17!==0,question:questions[(i+Math.floor(i/7))%3],running:i===0,hour:(i*7)%24}));
        const select=(name,items)=>'<label>'+name+' <select aria-label="'+name+'">'+items.map(v=>'<option>'+v+'</option>').join('')+'</select></label>';
        root.innerHTML='<h2>概览</h2><div class="tools"><button data-scope="我的视角">我的视角</button><button data-scope="管理视角" class="selected">管理视角</button><button data-refresh>刷新全部</button><small data-updated>本地演示数据</small></div><section class="panel"><h3>筛选条件</h3><div class="tools">'+select('时间范围',['过去7天','过去24小时','过去30天','自定义'])+'<label hidden>开始日期 <input type="date"></label><label hidden>结束日期 <input type="date"></label>'+select('应用类型',['全部类型','智能体','工作流'])+select('应用',['全部应用',...apps])+select('用户',['全部用户',...users])+select('模型',['全部模型','对话模型','推理模型'])+'<label>用户范围 <select aria-label="用户范围"><option>有调用记录</option><option>全部用户</option></select></label></div><small data-period></small></section><h3>核心分析</h3><div class="platform-grid"></div>';
        const [range,type,app,user,model,userRange]=root.querySelectorAll('select');
        const dates=[...root.querySelectorAll('[type=date]')];
        const day=offset=>{const d=new Date();d.setDate(d.getDate()-offset);return d.toLocaleDateString('sv-SE')};
        dates[0].value=day(6);dates[1].value=day(0);
        let scope='管理视角';
        let chart;
        const filterUsers = () => {
            const previous = user.value;
            user.innerHTML = ['全部用户', ...users, ...(userRange.selectedIndex ? ['未活跃成员'] : [])]
                .map(name=>'<option>'+name+'</option>').join('');
            if ([...user.options].some(option=>option.value===previous)) user.value=previous;
        };
        function render(){
            dates.forEach(d=>d.parentElement.hidden=range.value!=='自定义');
            dates[0].max=dates[1].value;dates[1].min=dates[0].value;
            const rows=data.filter(r=>(range.value==='自定义'?day(r.days)>=dates[0].value&&day(r.days)<=dates[1].value:r.days<({'过去7天':7,'过去24小时':1,'过去30天':30})[range.value])&&(scope==='管理视角'||r.user==='我')&&[type,app,user,model].every((s,i)=>!s.selectedIndex||s.value===[r.type,r.app,r.user,r.model][i]));
            const card=(name,html)=>'<section class="panel"><h3>'+name+'</h3>'+(html||'<small>当前范围暂无记录</small>')+'</section>';
            const line=(a,b)=>'<div class="metric-line"><span>'+a+'</span><b>'+b+'</b></div>';
            function totals(key,weighted=false){const map=new Map();rows.forEach(r=>map.set(r[key],(map.get(r[key])||0)+(weighted?r.tokens:1)));return [...map].sort((a,b)=>b[1]-a[1])}
            const ranking=(key,w)=>totals(key,w).map(([label,count])=>line(label,count.toLocaleString())).join('');
            const tokens=rows.reduce((sum,r)=>sum+r.tokens,0);
            const trend=totals('days',true).sort((a,b)=>b[0]-a[0]);
            const start = range.value==='自定义' ? dates[0].value : day(range.selectedIndex===2 ? 29 : range.selectedIndex===1 ? 0 : 6);
            const end = range.value==='自定义' ? dates[1].value : day(0);
            const dayLength = 86400000;
            const startTime = Date.parse(start), endTime = Date.parse(end);
            const dateText = time => new Date(time).toISOString().slice(0,10);
            root.querySelector('[data-period]').textContent = Number.isFinite(startTime+endTime)
                ? '当前周期 '+start+' 至 '+end+'　环比周期 '+dateText(startTime-(endTime-startTime+dayLength))+' 至 '+dateText(startTime-dayLength)
                : '请选择开始和结束日期';
            const countUsers = totals('user').length;
            const metrics = [
                ['总 Token',tokens.toLocaleString()],['调用次数',rows.length],['活跃应用',totals('app').length],
                ['成功率',rows.length?(100*rows.filter(r=>r.ok).length/rows.length).toFixed(1)+'%':'—'],
                ['平均 Token / 次',rows.length?Math.round(tokens/rows.length).toLocaleString():'—'],
                ['失败 Token',rows.filter(r=>!r.ok).reduce((sum,r)=>sum+r.tokens,0).toLocaleString()],
                ['活跃真人用户',countUsers],['有效真人账号',3],['覆盖活跃用户',countUsers],
                ['用户覆盖率',Math.round(countUsers/3*100)+'%']
            ];
            const words = [['销售额','地区'],['年假','申请'],['订单','增长']];
            const cloud = totals('question').flatMap(([q,count])=>words[questions.indexOf(q)].map(word=>
                '<span class="overview-word" style="font-size:'+Math.min(28,13+count)+'px">'+word+'</span>')).join('');
            const cells = Array.from({length:168},(_,i)=>{
                const weekday=Math.floor(i/24),hour=i%24;
                const value=rows.filter(r=>new Date(day(r.days)+'T00:00:00').getDay()===weekday&&r.hour===hour).length;
                const label=['周日','周一','周二','周三','周四','周五','周六'][weekday]+' '+hour+' 时 · '+value+' 次';
                return '<span title="'+label+'" aria-label="'+label+'" style="background:rgba(56,100,233,'+Math.min(.92,.07+value*.25)+')"></span>';
            }).join('');
            chart?.dispose();
            root.querySelector('.platform-grid').innerHTML =
                '<div class="overview-wide">'+card('核心指标','<div class="overview-metrics">'+metrics.map(([label,value])=>line(label,value)).join('')+'</div>')+'</div>'
                +card('用量趋势','<div class="overview-chart" role="img" aria-label="Token 与调用次数趋势"></div>')
                +card('问题词云',cloud)+card('高频问题',ranking('question',false))
                +card('应用 Token 排行',ranking('app',true))+card('用户 Token 排行',ranking('user',true))
                +card('当前进行中',rows.filter(r=>r.running).map(r=>line(r.app,'运行中')).join(''))
                +card('最近动态',rows.filter(r=>!r.running).slice(0,5).map(r=>line(r.app,r.ok?'成功':'失败')).join(''))
                +card('Token 结构',line('输入 Token',Math.floor(tokens*.82).toLocaleString())+line('输出 Token',(tokens-Math.floor(tokens*.82)).toLocaleString()))
                +card('模型 Token 分布',ranking('model',true))
                +card('使用时段热力图','<div class="overview-heatmap">'+cells+'</div>');
            chart=echarts.init(root.querySelector('.overview-chart'));
            chart.setOption({
                tooltip:{trigger:'axis'},legend:{data:['Token','调用次数']},
                grid:{left:56,right:40,top:47,bottom:32},
                xAxis:{type:'category',data:trend.map(([d])=>day(d).slice(5))},
                yAxis:[{type:'value'},{type:'value',minInterval:1}],
                series:[{name:'Token',type:'line',smooth:true,data:trend.map(([,num])=>num)},
                    {name:'调用次数',type:'bar',yAxisIndex:1,data:trend.map(([d])=>rows.filter(r=>r.days===d).length)}]
            });
        }
        root.onchange=event=>{if(event.target===userRange)filterUsers();render()};
        root.querySelector('[data-refresh]').onclick=()=>{
            root.querySelector('[data-updated]').textContent='本地演示数据 · 更新 '+new Date().toLocaleTimeString('zh-CN');
            render();
        };
        const cleanup = event => {
            if (event.detail.view==='dashboard') return;
            chart?.dispose();
            document.removeEventListener('view-loaded',cleanup);
        };
        document.addEventListener('view-loaded',cleanup);
        root.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;root.querySelectorAll('[data-scope]').forEach(el=>el.classList.toggle('selected',el===b));user.disabled=scope==='我的视角';if(user.disabled)user.selectedIndex=0;render()});
        render();
    }
})();
