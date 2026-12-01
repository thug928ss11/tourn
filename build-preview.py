"""Extract literal menu declarations from ero.txt without executing game code."""
from pathlib import Path
import re,json,hashlib
source=Path('../../ero.txt').read_text(encoding='utf-8')

def balanced(text,start,opening='{',closing='}'):
 depth=0;quote=None;escape=False
 for i in range(start,len(text)):
  c=text[i]
  if quote:
   if escape:escape=False
   elif c=='\\':escape=True
   elif c==quote:quote=None
  elif c in '\"\'':quote=c
  elif c==opening:depth+=1
  elif c==closing:
   depth-=1
   if depth==0:return text[start:i+1],i+1
 return '',start

def splitargs(body):
 parts=[];start=0;depth=0;quote=None;escape=False
 for i,c in enumerate(body):
  if quote:
   if escape:escape=False
   elif c=='\\':escape=True
   elif c==quote:quote=None
  elif c in '\"\'':quote=c
  elif c in '({[':depth+=1
  elif c in ')}]':depth-=1
  elif c==',' and depth==0:parts.append(body[start:i].strip());start=i+1
 parts.append(body[start:].strip());return parts
def literal(text):
 text=text.strip()
 if len(text)>1 and text[0] in '\"\'' and text[-1]==text[0]:return text[1:-1]
 if text in ('true','false'):return text=='true'
 try:return float(text)
 except ValueError:return None
def prop(body,key):
 m=re.search(r'\b'+key+r'\s*=\s*',body)
 if not m:return None
 rest=body[m.end():];parts=splitargs(rest)
 return parts[0].strip() if parts else None
def field(body,key):
 v=prop(body,key);return literal(v) if v is not None else None

def parse_value(value):
 raw=literal(value)
 if raw is not None:return raw
 if value.startswith('{'):
  result={}
  for entry in splitargs(value[1:-1]):
   match=re.match(r'\s*(\w+)\s*=\s*(.*)',entry,re.S)
   if match:result[match[1]]=parse_value(match[2].strip())
  return result
 rgb=re.fullmatch(r'Color3\.fromRGB\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',value)
 if rgb:return '#'+''.join(f'{int(c):02x}' for c in rgb.groups())
 enum=re.fullmatch(r'Enum\.\w+\.(\w+)',value)
 if enum:return enum[1]
 return None
states={}
for name in ['COMBAT','MISC','ESP','CHAMS','SELF','WORLD','SILENT']:
 match=re.search(r'\blocal\s+'+name+r'\s*=\s*\{',source)
 if match:
  table,_=balanced(source,source.index('{',match.start()));states[name]=parse_value(table)
state_alias={'A':'COMBAT.Aim','S':'COMBAT.Smooth','E':'COMBAT.Ease','H':'COMBAT.Hit','O':'COMBAT.Offset','P':'COMBAT.Pred','PL':'COMBAT.Pull','J':'COMBAT.Jump','SA':'COMBAT.SelfAir','EDGE':'COMBAT.Edge','ABB':'COMBAT.AntiBob','ASB':'COMBAT.AntiSnap','N':'COMBAT.Snap','D':'COMBAT.Delay','PREF':'COMBAT.Offset.Pref'}
def resolve_default(expression):
 if not expression:return None
 raw=parse_value(expression)
 if raw is not None:return raw
 parts=expression.split('.')
 if parts[0] in state_alias:parts=state_alias[parts[0]].split('.')+parts[1:]
 result=states
 for part in parts:
  if not isinstance(result,dict):return None
  result=result.get(part)
 return result if not isinstance(result,dict) else None

categories={'CombatTab':'Combat','VisualsTab':'Visuals','MiscTab':'Misc','ExtraTab':'Settings'}
pages={};aliases={};sections=[];section_alias={}
for m in re.finditer(r'(\w+)\s*=\s*(\w+):SubTab\(\{\s*Name\s*=\s*"([^"]+)"',source):
 var,parent,name=m.groups()
 if parent in categories:pages[var]={'category':categories[parent],'name':name,'sections':[]}
aliases.update({'ChamsSubTab':'ESPSubTab','WeaponsSubTab':'ToolsSubTab','UtilitySubTab':'ToolsSubTab','CharacterSubTab':'MainSubTab','HoodSubTab':'ToolsSubTab','ToolCustomizationTab':'ToolsSubTab','silentTab':'silentPage'})
pages['appearancePage']={'category':'Settings','name':'Appearance','sections':[]}
aliases.update({'parent':'appearancePage','SettingsPage':'ExtraConfigTab','colors':'spin'})
pages['silentPage']={'category':'Combat','name':'Silent Aim','sections':[],'conditional':'Da Hood only'}
def resolve(var):
 for _ in range(5):
  if var in aliases:var=aliases[var]
 return var
start=0
end=len(source)
code=source[start:end]
# Sections and their local variable lifetimes are read in source order.
pattern=r'(?P<section>(?P<var>[\w.]+)\s*=\s*(?:[\w.]+\s+or\s+)?(?P<page>\w+):Section\(\s*"(?P<title>[^"]+)"\s*,\s*(?P<side>[12])\s*\))|(?P<control>(?P<owner>[\w.]+):(?P<kind>Toggle|Dropdown|Slider|Keybind|ColorPicker|Colorpicker|Textbox|Input|List|Button|Label)\s*\()|(?P<slider>\bslider\()|(?P<check>\baddCheck\()|(?P<helper>\b(?:toggle|choice)\()'
for m in re.finditer(pattern,code):
 if m.group('section'):
  page=resolve(m.group('page'))
  # The local variable "tab" is reused for Configs and Cosmetics.
  if page=='tab':page='ExtraConfigTab' if m.start()<code.find('local tab=VisualsTab:SubTab({Name="Cosmetics"})') else 'cosmeticsPage'
  if page=='overlayTab':page='overlayTab'
  if page=='cosmeticsPage' and page not in pages:pages[page]={'category':'Visuals','name':'Cosmetics','sections':[]}
  if page not in pages:continue
  group={'name':m.group('title'),'side':int(m.group('side')),'controls':[],'line':source[:start+m.start()].count('\n')+1}
  # The same Emotes section is referenced twice, not created twice.
  existing=next((s for s in pages[page]['sections'] if s['name']==group['name']),None)
  group=existing or group
  if not existing:pages[page]['sections'].append(group);sections.append(group)
  section_alias[m.group('var')]=group
  continue
 if m.group('control'):
  owner,kind=m.group('owner'),m.group('kind');group=section_alias.get(resolve(owner))
  if not group:continue
  at=m.end()
  while at<len(code) and code[at].isspace():at+=1
  if code[at:at+1]!='{':
   if kind=='Button':
    match=re.match(r'\s*\)\s*:Add\(\s*"([^"]+)"',code[at:])
    if match:group['controls'].append({'type':'button','label':match[1]})
   if kind=='Label':
    args,_=balanced(code,m.end()-1,'(',')');label=literal(splitargs(args[1:-1])[0]) if args else None
    if label:group['controls'].append({'type':'label','label':label})
   continue
  body,_=balanced(code,at);label=field(body,'Text') or field(body,'Name')
  if not isinstance(label,str):continue
  control={'type':kind.lower(),'label':label,'flag':field(body,'Flag'),'default':resolve_default(prop(body,'Default'))}
  if kind=='Dropdown':
   options=prop(body,'Options') or ''
   control['options']=re.findall(r'"([^"]+)"',options) if options.startswith('{') else []
   control['optionsSource']=options if not options.startswith('{') else None
  if kind=='Slider':
   control.update(min=field(body,'Min'),max=field(body,'Max'),decimals=field(body,'Decimals') or 0,suffix=field(body,'Suffix') or '')
  if kind=='Keybind':control.update(default=resolve_default(prop(body,'Default')) or prop(body,'Default') or 'None',mode=resolve_default(prop(body,'Mode')) or 'Toggle')
  control['hint']=field(body,'Hint')
  group['controls'].append(control)
 elif m.group('slider'):
  args,_=balanced(code,m.end()-1,'(',')');args=splitargs(args[1:-1]) if args else []
  if len(args)<6:continue
  group=section_alias.get(args[0]);label=literal(args[1])
  if group and isinstance(label,str):group['controls'].append({'type':'slider','label':label,'flag':literal(args[2]),'min':literal(args[3]),'max':literal(args[4]),'decimals':literal(args[5]) or 0,'suffix':literal(args[8]) if len(args)>8 else (literal(args[6]) if len(args)>6 else ''), 'default':resolve_default(args[6]+'.'+str(literal(args[7]))) if len(args)>7 else None})
 elif m.group('check'):
  args,_=balanced(code,m.end()-1,'(',')');args=splitargs(args[1:-1]) if args else []
  if len(args)>2 and isinstance(literal(args[0]),str):section_alias['checks']['controls'].append({'type':'toggle','label':literal(args[0]),'flag':literal(args[1]),'default':literal(args[2]) in ('TargetPlayers','TargetNPCs')})
 elif m.group('helper'):
  args,_=balanced(code,m.end()-1,'(',')');args=splitargs(args[1:-1]) if args else []
  if len(args)>2 and args[0] in section_alias and isinstance(literal(args[1]),str):
   control={'type':'toggle' if m.group('helper').startswith('toggle') else 'dropdown','label':literal(args[1]),'flag':literal(args[2]),'default':None}
   if control['type']=='dropdown' and len(args)>3:control['options']=re.findall(r'"([^"]+)"',args[3])
   section_alias[args[0]]['controls'].append(control)

# Source-defined shared option lists, expanded for browser controls.
shared={'parts':['Head','UpperTorso','LowerTorso','HumanoidRootPart','Torso','LeftUpperArm','RightUpperArm','LeftLowerArm','RightLowerArm','LeftHand','RightHand','LeftUpperLeg','RightUpperLeg','LeftLowerLeg','RightLowerLeg','LeftFoot','RightFoot']}
shared['airParts']=['Same']+shared['parts']
for name in ['COMBAT_EASE_STYLES','SELFCHAMS_MATERIALS','CHAMS_MATERIALS']:
 match=re.search(r'\b'+name+r'\s*=\s*\{',source)
 if match:
  body,_=balanced(source,source.index('{',match.start()));shared[name]=re.findall(r'"([^"]+)"',body)
shared['EASE_STYLES']=shared.get('COMBAT_EASE_STYLES',[])
for group in sections:
 if group['name']=='Style Parameters':
  position=source.index('local params=EasingSubTab:Section("Style Parameters",2)')
  block=source[position:source.index('local bez=',position)]
  for label,key,low,high in re.findall(r'\{"([^"]+)","(\w+)",([.\d]+),([.\d]+)\}',block):
   group['controls'].append({'type':'slider','label':label,'flag':'HvHEaseParam'+key,'min':float(low),'max':float(high),'decimals':0 if key=='Steps' else 2,'default':resolve_default('E.'+key)})
 if group['name']=='Bezier Handles':
  for key in ['BX1','BY1','BX2','BY2']:
   group['controls'].append({'type':'slider','label':'Bezier '+key,'flag':'HvHEase'+key,'min':0,'max':1,'decimals':2,'default':resolve_default('E.'+key)})
 if group['name']=='Delays':
  position=source.index('local delays=PredictionSubTab:Section("Delays",2)')
  block=source[position:source.index('delays:Toggle({Text="Jump Delay"',position)]
  controls=[]
  for label,key in re.findall(r'\{"([^"]+)","(\w+)"\}',block):
   controls.append({'type':'slider','label':label,'flag':'HvHDelay'+key,'min':0,'max':2000,'decimals':0,'suffix':' ms','default':resolve_default('D.'+key)})
  group['controls'][1:1]=controls
defaults={'HvHAimMaxDistance':3000,'HvHAimMouseSens':1,'HvHSmoothValue':80,'HvHSelfAirSmooth':80,'AimFOVRadius':150,'AimFOVSides':64,'AimFOVThickness':1,'AimFOVEdgeOpacity':.3,'HvHHitGroundPart':'Head','HvHHitJumpPart':'Head','HvHHitFallPart':'Head','CompactAimType':'Cam','HvHAimSelection':'Closest To Cursor','AimKey':'E'}
for page in pages.values():
 for group in page['sections']:
  if group['name']=='Theme Preset':
   for control in group['controls']:
    if control['type']=='dropdown':control.update(options=['Midnight','Graphite','Rose Quartz','Lavender','Mint','Arctic','Amber','Cherry','Pink & Black'],default='Midnight')
  if group['name']=='Theme Colours':
   for name in ['Accent','Background','Text','Inactive Text','Inline','Tab','Hovered Element','Outline','Content','Element','Toggle','Dark Text']:
    group['controls'].append({'type':'colorpicker','label':name,'flag':'theme_'+name,'default':None})
for group in sections:
 seen=set();clean=[]
 for control in group['controls']:
  key=control.get('flag') or (control['type'],control['label'])
  if key in seen:continue
  seen.add(key)
  if control.get('flag') in defaults:control['default']=defaults[control['flag']]
  if control['type']=='dropdown' and not control.get('options'):control['options']=shared.get(control.get('optionsSource'),[])
  clean.append(control)
 group['controls']=clean
result={'source':'ero.txt','sourceSha256':hashlib.sha256(source.encode()).hexdigest(),'categories':[]}
for category in categories.values():
 result['categories'].append({'name':category,'pages':[p for p in pages.values() if p['category']==category and (p['sections'] or p['name']=='Configs')]})
Path('dist/preview-data.js').write_text('window.IVERA_PREVIEW_DATA = '+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print(json.dumps({c['name']:[{'page':p['name'],'sections':len(p['sections']),'controls':sum(len(g['controls']) for g in p['sections'])} for p in c['pages']] for c in result['categories']},indent=2))
