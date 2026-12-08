import{A as e,Bt as t,H as n,I as r,Jt as i,L as a,N as o,O as s,P as c,Q as l,R as u,S as d,Vt as f,Y as p,a as m,dt as h,gt as g,lt as _,mt as v,qt as y,rt as b,ut as x,x as S,yt as C,z as w}from"./CI15fvGn.js";import"./B8UK1oE5.js";import{n as T}from"./CDTnH3rw.js";import{t as E}from"./BNShj6NC.js";import{t as D}from"./BmYiw4hW.js";import{t as O}from"./9nTMUV7Z.js";import{Kt as k,X as A,ft as j,it as M,vt as N}from"./C-wMOQNR.js";import{t as P}from"./DcYq3NoH.js";import{t as F}from"./CRzVBqPN.js";import{n as I,t as ee}from"./De8lej4o.js";import{t as L}from"./HkWhJvIS.js";import{t as R}from"./D0-aMcWK.js";import{t as z}from"./ClgkqB7V.js";import{t as B}from"./yYaxS_nG.js";import{t as te}from"./Du6YU3LM.js";import{c as ne,l as re,s as ie,u as ae}from"./ElrN7lNO.js";import{t as oe}from"./DXYJ-ywE.js";var se=`# Terraform AWS IAM Role Module for Serverless Workers on Bedrock AgentCore.
# Creates the IAM role Temporal assumes to invoke your AgentCore Runtimes.
#
# This is not the AgentCore execution role, which AgentCore assumes to pull
# your image. This role is assumed by Temporal to start a session.
module "serverless-worker-agentcore" {
  source = "terraform-modules/modules/serverless-workers/aws/agentcore"

  external_id = "<external-id>"

  # IAM principals allowed to assume this role to invoke your workers.
  # Temporal Cloud provides these values; for self-hosted deployments,
  # use the IAM identity your Temporal service runs as.
  temporal_cloud_principals = [
    "<principal-arn>",
  ]

  # Runtime Endpoint ARNs, the same four-part value the Version takes.
  agent_runtime_arns = [
    "arn:aws:bedrock-agentcore:us-west-2:123456789012:runtime/my-worker-abc123/runtime-endpoint/DEFAULT",
  ]

  # Optional: override the default role name
  # role_name = "Temporal-Cloud-Serverless-Worker-AgentCore"
}

# Once applied, provide the role_arn output value to Temporal.
`,ce=`# Terraform GCP Service Account Module for Cloud Run Serverless Workers.
module "serverless-worker-cloud-run" {
  source = "github.com/temporalio/terraform-modules//modules/serverless-workers/gcp/cloud-run"

  project_id                   = "__TEMPORAL_GCP_PROJECT_ID__"
  invoker_account_id           = "temporal-worker-pool-invoker"
  runner_service_account_email = ""

  # REPLACE BEFORE APPLY with the email of the service account permitted to impersonate the invoker.
  impersonator_service_account_emails = [
    "<REPLACE-WITH-IMPERSONATOR-SERVICE-ACCOUNT-EMAIL>",
  ]
}

# Once applied, use the invoker_email output value as the Service Account for the Worker deployment.
`,le=`# Terraform AWS IAM Role Module for Serverless Workers.
# Creates the IAM role Temporal Cloud assumes to invoke your Lambda functions.
module "serverless-worker-lambda" {
  source = "terraform-modules/modules/serverless-workers/aws/lambda"

  external_id = "<external-id>"

  # IAM principals allowed to assume this role to invoke your workers.
  # Temporal Cloud provides these values; for self-hosted deployments,
  # use the IAM identity your Temporal service runs as.
  temporal_cloud_principals = [
    "<principal-arn>",
  ]

  lambda_function_arns = [
    "arn:aws:lambda:us-east-1:123456789012:function:my-worker-1",
    "arn:aws:lambda:us-east-1:123456789012:function:my-worker-2",
  ]

  # Optional: override the default role name
  # role_name = "Temporal-Cloud-Serverless-Worker"
}

# Once applied, provide the role_arn output value to Temporal Cloud.
`,ue=`AWSTemplateFormatVersion: '2010-09-09'
Description: >-
  The IAM role Temporal assumes to invoke your Bedrock AgentCore Runtimes.
  This is not the AgentCore execution role, which AgentCore itself assumes to
  pull your image; this one is assumed by Temporal to start a session.
Parameters:
  AssumeRoleExternalId:
    Type: String
    MinLength: 1
    Description: >-
      The External ID Temporal presents when assuming this role. It must match
      the External ID on the Worker Deployment Version, or the assume fails.
  TemporalPrincipal:
    Type: String
    Default: temporal.io
    Description: >-
      Temporal Cloud: leave this as temporal.io. Self-hosted: the ARN of the
      IAM identity your Temporal service runs as, for example
      arn:aws:iam::123456789012:role/temporal-server.
  AgentRuntimeArns:
    Type: CommaDelimitedList
    Default: '*'
    Description: >-
      Runtime ARNs this role may invoke. Narrow this to your runtimes rather
      than leaving it as *.
Conditions:
  # Temporal Cloud assumes the role as a service principal. A self-hosted
  # server assumes it as whatever IAM identity it runs as, which is an AWS
  # principal rather than a service, so the trust policy differs by key.
  TemporalIsService: !Equals [!Ref TemporalPrincipal, 'temporal.io']
Resources:
  TemporalAgentCoreRole:
    Type: AWS::IAM::Role
    Properties:
      AssumeRolePolicyDocument:
        Version: '2012-10-17'
        Statement:
          - Effect: Allow
            Principal: !If
              - TemporalIsService
              - Service: temporal.io
              - AWS: !Ref TemporalPrincipal
            Action: sts:AssumeRole
            Condition:
              StringEquals:
                sts:ExternalId: !Ref AssumeRoleExternalId
      Policies:
        - PolicyName: InvokeAgentCore
          PolicyDocument:
            Version: '2012-10-17'
            Statement:
              # InvokeAgentRuntime starts the session. GetAgentRuntimeEndpoint
              # is what validation calls first, so a role without it fails when
              # the Version is created rather than when a Worker is needed.
              - Effect: Allow
                Action:
                  - bedrock-agentcore:InvokeAgentRuntime
                  - bedrock-agentcore:GetAgentRuntimeEndpoint
                Resource: !Ref AgentRuntimeArns
Outputs:
  RoleArn:
    Description: Put this in the IAM Role ARN field on the Worker Deployment Version.
    Value: !GetAtt TemporalAgentCoreRole.Arn
`,de=`AWSTemplateFormatVersion: '2010-09-09'
Resources:
  TemporalWorkerRole:
    Type: AWS::IAM::Role
    Properties:
      AssumeRolePolicyDocument:
        Version: '2012-10-17'
        Statement:
          - Effect: Allow
            Principal:
              Service: temporal.io
            Action: sts:AssumeRole
            Condition:
              StringEquals:
                sts:ExternalId: <your-external-id>
      Policies:
        - PolicyName: InvokeLambda
          PolicyDocument:
            Version: '2012-10-17'
            Statement:
              - Effect: Allow
                Action: lambda:InvokeFunction
                Resource: '*'
`,V=`https://github.com/temporalio/terraform-modules/tree/main/modules/serverless-workers`,fe=w(`<div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div>`);function pe(e,o){f(o,!0);let s=m(o,`values`,15);var c=fe(),l=_(c);{let e=C(()=>o.fieldId(`agentCoreEndpointArn`)),t=C(()=>o.fieldId(`agentCoreEndpointArn`)),n=C(()=>P(`workers.agentcore-endpoint-arn-label`)),r=C(()=>{var e;return((e=o.errors.agentCoreEndpointArn)==null?void 0:e[0])||P(`workers.agentcore-endpoint-arn-hint`)}),i=C(()=>{var e;return!!((e=o.errors.agentCoreEndpointArn)!=null&&e[0])}),a=C(()=>P(`workers.agentcore-endpoint-arn-placeholder`));F(l,{get id(){return p(e)},get name(){return p(t)},spellcheck:!1,get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,class:`flex-1`,get value(){return s().agentCoreEndpointArn},set value(e){s(s().agentCoreEndpointArn=e,!0)}})}var u=h(l,2);O(u,{variant:`tertiary`,type:`button`,href:`https://console.aws.amazon.com/bedrock-agentcore`,target:`_blank`,get TrailingIcon(){return N},children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.open-agentcore-console`)]),a(e,i)},$$slots:{default:!0}}),i(c),a(e,c),t()}var H=(e,t,n)=>{let r=(n??``).split(`,`).map(e=>e.trim()).filter(Boolean);if(!r.length)return e;let i=r.map(e=>`    "${e}",`).join(`
`);return e.replace(RegExp(`(${t}\\s*=\\s*\\[)[^\\]]*(\\])`),(e,t,n)=>`${t}\n${i}\n  ${n}`)},me=(e,{externalId:t,lambdaArn:n,agentCoreEndpointArn:r})=>{let i=e;return t&&(i=i.replace(/(external_id\s*=\s*)"[^"]*"/,(e,n)=>`${n}"${t}"`)),i=H(i,`lambda_function_arns`,n),i=H(i,`agent_runtime_arns`,r),i},he=w(`<div class="-mt-8 flex flex-col gap-3 pt-3"><!></div>`);function U(n,r){f(r,!0);let o=m(r,`open`,15,!1);oe(n,{get Icon(){return M},get title(){return r.title},class:`rounded-lg border-0 bg-surface-secondary [&>div>button:hover>div>svg:last-child]:bg-interactive-tertiary-hover [&>div>button:hover]:bg-transparent [&>div>button>div>svg:last-child]:-m-1 [&>div>button>div>svg:last-child]:box-content [&>div>button>div>svg:last-child]:rounded [&>div>button>div>svg:last-child]:p-1 [&_h3]:text-sm`,get open(){return o()},set open(e){o(e)},children:(t,n)=>{var o=he(),s=_(o);e(s,()=>r.children),i(o),a(t,o)},$$slots:{default:!0}}),t()}var W=w(`<!> <!>`,1),ge=w(`<p class="text-sm text-secondary"> </p> <div class="flex flex-wrap items-center gap-4"><!> <!></div>`,1),_e=w(`<p class="text-sm text-secondary"> <!> </p> <!>`,1),ve=w(`<div class="flex flex-col gap-4"><!> <!> <!></div>`);function G(e,o){f(o,!0);let s=m(o,`values`,15),l=m(o,`terraformModuleHref`,3,V),u={lambda:{parameter:`LambdaFunctionARNs`,field:`lambdaArn`},agentcore:{parameter:`AgentRuntimeArns`,field:`agentCoreEndpointArn`},"cloud-run":void 0,modal:void 0},d=C(()=>u[o.provider]),S=C(()=>o.templates===null||o.templates===void 0?void 0:o.templates.cloudFormation),w=C(()=>(p(S)===null||p(S)===void 0?void 0:p(S).template)??``),T=C(()=>me((o.templates===null||o.templates===void 0?void 0:o.templates.terraform)??``,{externalId:s().roleExternalId,lambdaArn:s().lambdaArn,agentCoreEndpointArn:s().agentCoreEndpointArn})),D=C(()=>{let e=p(S)===null||p(S)===void 0?void 0:p(S).url;if(!e)return`https://console.aws.amazon.com/cloudformation/`;let t=[`templateURL=${encodeURIComponent(e)}`];s().roleExternalId&&t.push(`param_AssumeRoleExternalId=${encodeURIComponent(s().roleExternalId)}`);let n=p(d)&&s()[p(d).field];return p(d)&&n&&t.push(`param_${p(d).parameter}=${encodeURIComponent(n)}`),`https://console.aws.amazon.com/cloudformation/home#/stacks/create/review?${t.join(`&`)}`}),k=g(!1),A=g(`cloudformation`);function j(){let e=new Blob([p(w)],{type:`text/yaml`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=(p(S)===null||p(S)===void 0?void 0:p(S).fileName)??`template.yaml`,n.click(),URL.revokeObjectURL(t)}var M=ve(),L=_(M);{let e=C(()=>o.fieldId(`iamRoleArn`)),t=C(()=>o.fieldId(`iamRoleArn`)),n=C(()=>P(`workers.iam-role-label`)),r=C(()=>{var e;return((e=o.errors.iamRoleArn)==null?void 0:e[0])||P(`workers.iam-role-hint`)}),i=C(()=>{var e;return!!((e=o.errors.iamRoleArn)!=null&&e[0])}),a=C(()=>P(`workers.iam-role-placeholder`));F(L,{get id(){return p(e)},get name(){return p(t)},spellcheck:!1,get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,get value(){return s().iamRoleArn},set value(e){s(s().iamRoleArn=e,!0)}})}var R=h(L,2);{let e=C(()=>o.fieldId(`roleExternalId`)),t=C(()=>o.fieldId(`roleExternalId`)),n=C(()=>P(`workers.external-id-label`)),r=C(()=>{var e;return((e=o.errors.roleExternalId)==null?void 0:e[0])||P(`workers.external-id-hint`)}),i=C(()=>{var e;return!!((e=o.errors.roleExternalId)!=null&&e[0])}),a=C(()=>P(`workers.external-id-placeholder`));F(R,{get id(){return p(e)},get name(){return p(t)},get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,get value(){return s().roleExternalId},set value(e){s(s().roleExternalId=e,!0)}})}var z=h(R,2);{let e=C(()=>P(`workers.no-role-prompt`));U(z,{get title(){return p(e)},get open(){return p(k)},set open(e){v(k,e,!0)},children:(e,t)=>{var o=W(),s=x(o);ee(s,{children:(e,t)=>{var i=W(),o=x(i);{let e=C(()=>p(A)===`cloudformation`);I(o,{variant:`tertiary`,size:`sm`,get active(){return p(e)},onclick:()=>v(A,`cloudformation`),children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.cfn-tab`)]),a(e,i)},$$slots:{default:!0}})}var s=h(o,2);{let e=C(()=>p(A)===`terraform`);I(s,{variant:`tertiary`,size:`sm`,get active(){return p(e)},onclick:()=>v(A,`terraform`),children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.terraform-tab`)]),a(e,i)},$$slots:{default:!0}})}a(e,i)},$$slots:{default:!0}});var u=h(s,2),d=e=>{var t=ge(),o=x(t),s=_(o,!0);i(o);var c=h(o,2),l=_(c);O(l,{variant:`tertiary`,size:`sm`,get href(){return p(D)},target:`_blank`,get TrailingIcon(){return N},children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.launch-stack`)]),a(e,i)},$$slots:{default:!0}});var u=h(l,2);O(u,{variant:`tertiary`,size:`sm`,onclick:j,children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.download-template`)]),a(e,i)},$$slots:{default:!0}}),i(c),b(e=>r(s,e),[()=>P(`workers.launch-stack-description`)]),a(e,t)},f=e=>{var t=_e(),o=x(t),s=_(o,!0),c=h(s);E(c,{get href(){return l()},newTab:!0,children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.terraform-iam-module-link`)]),a(e,i)},$$slots:{default:!0}});var u=h(c,1,!0);i(o);var d=h(o,2);{let e=C(()=>P(`workers.terraform-iam-module-link`)),t=C(()=>P(`workers.copy-snippet`)),n=C(()=>P(`workers.copied`));B(d,{get content(){return p(T)},language:`text`,maxHeight:300,copyable:!0,get label(){return p(e)},get copyIconTitle(){return p(t)},get copySuccessIconTitle(){return p(n)}})}b((e,t)=>{r(s,e),r(u,t)},[()=>P(`workers.terraform-description-before`),()=>P(`workers.terraform-description-after`)]),a(e,t)};c(u,e=>{p(A)===`cloudformation`?e(d):e(f,-1)}),a(e,o)},$$slots:{default:!0}})}i(M),a(e,M),t()}var ye=`"__TEMPORAL_GCP_PROJECT_ID__"`,be=`<YOUR-GCP-PROJECT-ID>`,xe=`<REPLACE-WITH-IMPERSONATOR-SERVICE-ACCOUNT-EMAIL>`,Se=e=>e.replaceAll("${",()=>"$${").replaceAll(`%{`,()=>`%%{`);function Ce(e,t){let n=Se(t||be);return e.replaceAll(ye,()=>JSON.stringify(n))}function we(e){return e.includes(xe)}var Te=w(`<p class="text-sm text-warning"> </p>`),Ee=w(`<p class="text-sm text-secondary"> <!> </p> <!> <!> <p class="text-sm text-secondary"> </p>`,1),De=w(`<div class="flex flex-col gap-4"><!> <!></div>`);function Oe(e,o){f(o,!0);let s=m(o,`values`,15),l=C(()=>Ce((o.templates===null||o.templates===void 0?void 0:o.templates.terraform)??``,s().gcpProject)),u=C(()=>we(p(l))),d=g(!1);var S=De(),w=_(S);{let e=C(()=>o.fieldId(`gcpServiceAccount`)),t=C(()=>o.fieldId(`gcpServiceAccount`)),n=C(()=>P(`workers.gcp-service-account-label`)),r=C(()=>{var e;return((e=o.errors.gcpServiceAccount)==null?void 0:e[0])||P(`workers.gcp-service-account-hint`)}),i=C(()=>{var e;return!!((e=o.errors.gcpServiceAccount)!=null&&e[0])}),a=C(()=>P(`workers.gcp-service-account-placeholder`));F(w,{get id(){return p(e)},get name(){return p(t)},get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,get value(){return s().gcpServiceAccount},set value(e){s(s().gcpServiceAccount=e,!0)}})}var T=h(w,2);{let e=C(()=>P(`workers.cloud-run-setup-prompt`));U(T,{get title(){return p(e)},get open(){return p(d)},set open(e){v(d,e,!0)},children:(e,t)=>{var o=Ee(),s=x(o),d=_(s,!0),f=h(d);E(f,{href:`https://github.com/temporalio/terraform-modules/tree/main/modules/serverless-workers/gcp/cloud-run`,newTab:!0,children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.cloud-run-terraform-module-link`)]),a(e,i)},$$slots:{default:!0}});var m=h(f,1,!0);i(s);var g=h(s,2),v=e=>{var t=Te(),n=_(t,!0);i(t),b(e=>r(n,e),[()=>P(`workers.cloud-run-impersonator-warning`)]),a(e,t)};c(g,e=>{p(u)&&e(v)});var S=h(g,2);{let e=C(()=>P(`workers.cloud-run-terraform-module-link`)),t=C(()=>P(`workers.copy-snippet`)),n=C(()=>P(`workers.copied`));B(S,{get content(){return p(l)},language:`text`,maxHeight:300,copyable:!0,get label(){return p(e)},get copyIconTitle(){return p(t)},get copySuccessIconTitle(){return p(n)}})}var w=h(S,2),T=_(w,!0);i(w),b((e,t,n)=>{r(d,e),r(m,t),r(T,n)},[()=>P(`workers.cloud-run-terraform-description-before`),()=>P(`workers.cloud-run-terraform-description-after`),()=>P(`workers.cloud-run-invoker-handoff`)]),a(e,o)},$$slots:{default:!0}})}i(S),a(e,S),t()}var K=`africa-south1.asia-east1.asia-east2.asia-northeast1.asia-northeast2.asia-northeast3.asia-south1.asia-south2.asia-southeast1.asia-southeast2.australia-southeast1.australia-southeast2.europe-central2.europe-north1.europe-southwest1.europe-west1.europe-west2.europe-west3.europe-west4.europe-west6.europe-west8.europe-west9.europe-west10.europe-west12.me-central1.me-central2.me-west1.northamerica-northeast1.northamerica-northeast2.northamerica-south1.southamerica-east1.southamerica-west1.us-central1.us-east1.us-east4.us-east5.us-south1.us-west1.us-west2.us-west3.us-west4`.split(`.`),ke=w(`<div class="flex flex-col gap-4"><!> <!> <div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div></div>`);function Ae(e,o){f(o,!0);let s=m(o,`values`,15),c=m(o,`deployRegions`,19,()=>[...K]);var l=ke(),u=_(l);{let e=C(()=>o.fieldId(`gcpProject`)),t=C(()=>o.fieldId(`gcpProject`)),n=C(()=>P(`workers.gcp-project-label`)),r=C(()=>{var e;return(e=o.errors.gcpProject)==null?void 0:e[0]}),i=C(()=>{var e;return!!((e=o.errors.gcpProject)!=null&&e[0])}),a=C(()=>P(`workers.gcp-project-placeholder`));F(u,{get id(){return p(e)},get name(){return p(t)},get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,get value(){return s().gcpProject},set value(e){s(s().gcpProject=e,!0)}})}var d=h(u,2);{let e=C(()=>o.fieldId(`gcpRegion`)),t=C(()=>o.fieldId(`gcpRegion`)),n=C(()=>P(`workers.gcp-region-label`)),r=C(()=>P(`workers.gcp-region-hint`)),i=C(()=>P(`workers.gcp-region-placeholder`)),a=C(()=>P(`common.no-results`)),l=C(()=>{var e;return!((e=o.errors.gcpRegion)!=null&&e[0])}),u=C(()=>{var e;return(e=o.errors.gcpRegion)==null?void 0:e[0]});R(d,{get id(){return p(e)},get name(){return p(t)},get label(){return p(n)},get hintText(){return p(r)},get placeholder(){return p(i)},get options(){return c()},get noResultsText(){return p(a)},get valid(){return p(l)},get error(){return p(u)},allowCustomValue:!0,showChevron:!0,required:!0,get value(){return s().gcpRegion},set value(e){s(s().gcpRegion=e,!0)}})}var g=h(d,2),v=_(g);{let e=C(()=>o.fieldId(`gcpWorkerPool`)),t=C(()=>o.fieldId(`gcpWorkerPool`)),n=C(()=>P(`workers.gcp-worker-pool-label`)),r=C(()=>{var e;return(e=o.errors.gcpWorkerPool)==null?void 0:e[0]}),i=C(()=>{var e;return!!((e=o.errors.gcpWorkerPool)!=null&&e[0])}),a=C(()=>P(`workers.gcp-worker-pool-placeholder`));F(v,{get id(){return p(e)},get name(){return p(t)},get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,class:`flex-1`,get value(){return s().gcpWorkerPool},set value(e){s(s().gcpWorkerPool=e,!0)}})}var x=h(v,2);O(x,{variant:`tertiary`,type:`button`,href:`https://console.cloud.google.com/run/worker-pools`,target:`_blank`,get TrailingIcon(){return N},children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.open-cloud-run-console`)]),a(e,i)},$$slots:{default:!0}}),i(g),i(l),a(e,l),t()}var q=w(`<div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div>`);function je(e,o){f(o,!0);let s=m(o,`values`,15);var c=q(),l=_(c);{let e=C(()=>o.fieldId(`lambdaArn`)),t=C(()=>o.fieldId(`lambdaArn`)),n=C(()=>P(`workers.lambda-arn-label`)),r=C(()=>{var e;return(e=o.errors.lambdaArn)==null?void 0:e[0]}),i=C(()=>{var e;return!!((e=o.errors.lambdaArn)!=null&&e[0])});F(l,{get id(){return p(e)},get name(){return p(t)},spellcheck:!1,get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return o.resourcePlaceholder},required:!0,class:`flex-1`,get value(){return s().lambdaArn},set value(e){s(s().lambdaArn=e,!0)}})}var u=h(l,2);O(u,{variant:`tertiary`,type:`button`,href:`https://console.aws.amazon.com/lambda`,target:`_blank`,get TrailingIcon(){return N},children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.open-lambda-console`)]),a(e,i)},$$slots:{default:!0}}),i(c),a(e,c),t()}var Me=w(`<div class="flex flex-col gap-4"><div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div> <!> <!> <!></div>`);function Ne(e,o){f(o,!0);let s=m(o,`values`,15);var c=Me(),l=_(c),u=_(l);{let e=C(()=>o.fieldId(`modalAppName`)),t=C(()=>o.fieldId(`modalAppName`)),n=C(()=>P(`workers.modal-app-name-label`)),r=C(()=>{var e;return((e=o.errors.modalAppName)==null?void 0:e[0])||P(`workers.modal-app-name-hint`)}),i=C(()=>{var e;return!!((e=o.errors.modalAppName)!=null&&e[0])}),a=C(()=>P(`workers.modal-app-name-placeholder`));F(u,{get id(){return p(e)},get name(){return p(t)},spellcheck:!1,get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,class:`min-w-[12rem] flex-1`,get value(){return s().modalAppName},set value(e){s(s().modalAppName=e,!0)}})}var d=h(u,2);O(d,{variant:`tertiary`,type:`button`,href:`https://modal.com/apps`,target:`_blank`,get TrailingIcon(){return N},children:(e,t)=>{y();var i=n();b(e=>r(i,e),[()=>P(`workers.open-modal-dashboard`)]),a(e,i)},$$slots:{default:!0}}),i(l);var g=h(l,2);{let e=C(()=>o.fieldId(`modalFunctionName`)),t=C(()=>o.fieldId(`modalFunctionName`)),n=C(()=>P(`workers.modal-function-name-label`)),r=C(()=>{var e;return((e=o.errors.modalFunctionName)==null?void 0:e[0])||P(`workers.modal-function-name-hint`)}),i=C(()=>{var e;return!!((e=o.errors.modalFunctionName)!=null&&e[0])}),a=C(()=>P(`workers.modal-function-name-placeholder`));F(g,{get id(){return p(e)},get name(){return p(t)},spellcheck:!1,get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,get value(){return s().modalFunctionName},set value(e){s(s().modalFunctionName=e,!0)}})}var v=h(g,2);{let e=C(()=>o.fieldId(`modalEnvironment`)),t=C(()=>o.fieldId(`modalEnvironment`)),n=C(()=>P(`workers.modal-environment-label`)),r=C(()=>{var e;return((e=o.errors.modalEnvironment)==null?void 0:e[0])||P(`workers.modal-environment-hint`)}),i=C(()=>{var e;return!!((e=o.errors.modalEnvironment)!=null&&e[0])}),a=C(()=>P(`workers.modal-environment-placeholder`));F(v,{get id(){return p(e)},get name(){return p(t)},spellcheck:!1,get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},get placeholder(){return p(a)},required:!0,get value(){return s().modalEnvironment},set value(e){s(s().modalEnvironment=e,!0)}})}var x=h(v,2);{let e=C(()=>o.fieldId(`modalAppVersion`)),t=C(()=>o.fieldId(`modalAppVersion`)),n=C(()=>P(`workers.modal-version-label`)),r=C(()=>{var e;return((e=o.errors.modalAppVersion)==null?void 0:e[0])||P(`workers.modal-version-hint`)}),i=C(()=>{var e;return!!((e=o.errors.modalAppVersion)!=null&&e[0])});F(x,{get id(){return p(e)},get name(){return p(t)},spellcheck:!1,get label(){return p(n)},get hintText(){return p(r)},get error(){return p(i)},placeholder:`0`,get value(){return s().modalAppVersion},set value(e){s(s().modalAppVersion=e,!0)}})}i(c),a(e,c),t()}var Pe={reveal:200,conceal:150,swap:150},J=e=>({duration:z.current?0:Pe[e]}),Fe=()=>z.current?`instant`:`smooth`,Ie=async e=>{await l();let t=e==null?void 0:e.querySelector(`[aria-invalid="true"], [role="alert"]`);t&&(t.scrollIntoView({block:`center`,behavior:Fe()}),t.getAttribute(`role`)!==`alert`&&t.focus({preventScroll:!0}))},Le=w(`<button type="button" class="rounded-sm text-sm text-secondary underline decoration-dotted underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-interactive-primary"> </button>`),Re=w(`<span class="text-sm text-secondary"> </span>`),ze=w(`<span class="text-sm text-secondary" aria-hidden="true">·</span> <!>`,1),Be=w(`<span class="inline-flex items-center gap-1"><span class="text-sm font-medium"> </span> <!></span>`),Ve=w(`<div class="ml-auto"><!></div>`),He=w(`<div class="rounded-lg border border-primary"><div class="flex min-h-12 items-center gap-2 rounded-t-lg border-b border-primary bg-surface-secondary px-4 py-2"><!> <!></div> <div><!></div></div>`);function Y(n,l){f(l,!0);let g=m(l,`showRole`,3,!1),v=m(l,`bodyClass`,3,``);var y=u(),w=x(y),E=t=>{var n=He(),u=_(n),f=_(u);o(f,()=>{var e;return(e=l.region)==null?void 0:e.id},e=>{var t=Be(),n=_(t),o=_(n,!0);i(n);var u=h(n,2),d=e=>{let t=C(()=>l.region.role===`replica`?P(`workers.region-role-replica`):P(`workers.region-role-primary`));var n=ze(),o=h(x(n),2),s=e=>{L(e,{get text(){return l.roleTooltip},top:!0,width:260,children:(e,n)=>{var o=Le(),s=_(o,!0);i(o),b(()=>r(s,p(t))),a(e,o)},$$slots:{default:!0}})},u=e=>{var n=Re(),o=_(n,!0);i(n),b(()=>r(o,p(t))),a(e,n)};c(o,e=>{l.roleTooltip?e(s):e(u,-1)}),a(e,n)};c(u,e=>{l.region&&g()&&e(d)}),i(t),b(()=>r(o,l.region?l.region.label??l.region.id:l.title)),s(1,t,()=>D,()=>J(`swap`)),a(e,t)});var m=h(f,2),y=t=>{var n=Ve(),r=_(n);e(r,()=>l.action),i(n),a(t,n)};c(m,e=>{l.action&&e(y)}),i(u);var w=h(u,2),E=_(w);e(E,()=>l.children),i(w),i(n),b(e=>S(w,1,e),[()=>d(T(`px-4 pb-4 pt-5`,v()))]),a(t,n)},O=t=>{var n=u(),r=x(n);e(r,()=>l.children),a(t,n)};c(w,e=>{l.region||l.title?e(E):e(O,-1)}),a(n,y),t()}var Ue=w(`<!> <!>`,1);function We(i,o){f(o,!0);{let t=C(()=>P(`workers.provider-modal`));Y(i,{get title(){return p(t)},children:(t,i)=>{var s=Ue(),l=x(s),u=e=>{{let t=C(()=>P(`common.error-occurred`));te(e,{intent:`error`,get title(){return p(t)},class:`mb-4`,children:(e,t)=>{y();var i=n();b(()=>r(i,o.serverError)),a(e,i)},$$slots:{default:!0}})}};c(l,e=>{o.serverError&&e(u)});var d=h(l,2);e(d,()=>o.fields),a(t,s)},$$slots:{default:!0}})}t()}var X=[`lambda`,`agentcore`,`cloud-run`,`modal`],Z={lambda:{value:`lambda`,providerType:`aws-lambda`,icon:k,labelKey:`workers.provider-lambda`,descriptionKey:`workers.provider-lambda-description`,badgeLabel:`Lambda`,releaseStage:`public-preview`,templates:{terraform:le,cloudFormation:{template:de,fileName:`temporal-worker-role.yaml`}},terraformModuleHref:`${V}/aws/lambda`,fields:{resource:je,access:G},scaling:`invoke`,details:e=>{let{lambdaArn:t,iamRoleArn:n,roleExternalId:r}=re(e);return[{labelKey:`workers.preview-resource-lambda`,value:t,truncate:!0},{labelKey:`workers.preview-access-aws`,value:n,truncate:!0},{labelKey:`deployments.role-external-id`,value:r,truncate:!0}]}},agentcore:{value:`agentcore`,providerType:`aws-agentcore`,icon:k,labelKey:`workers.provider-agentcore`,descriptionKey:`workers.provider-agentcore-description`,badgeLabel:`AgentCore`,releaseStage:`pre-release`,templates:{terraform:se,cloudFormation:{template:ue,fileName:`temporal-agentcore-role.yaml`}},terraformModuleHref:`${V}/aws/agentcore`,fields:{resource:pe,access:G},scaling:`invoke`,details:e=>{let{agentCoreEndpointArn:t,iamRoleArn:n,roleExternalId:r}=ie(e);return[{labelKey:`workers.preview-resource-agentcore`,value:t,truncate:!0},{labelKey:`workers.preview-access-aws`,value:n,truncate:!0},{labelKey:`deployments.role-external-id`,value:r,truncate:!0}]}},"cloud-run":{value:`cloud-run`,providerType:`gcp-cloud-run`,icon:j,labelKey:`workers.provider-cloud-run`,descriptionKey:`workers.provider-cloud-run-description`,badgeLabel:`Cloud Run`,releaseStage:`public-preview`,templates:{terraform:ce},fields:{resource:Ae,access:Oe},scaling:`replicas`,details:e=>{let{gcpWorkerPool:t,gcpProject:n,gcpRegion:r,gcpServiceAccount:i}=ne(e);return[{labelKey:`workers.gcp-worker-pool-label`,value:t,truncate:!0},{labelKey:`workers.gcp-project-label`,value:n},{labelKey:`workers.gcp-region-label`,value:r},{labelKey:`workers.gcp-service-account-label`,value:i,truncate:!0}]}},modal:{value:`modal`,providerType:`modal-function`,icon:A,labelKey:`workers.provider-modal`,descriptionKey:`workers.provider-modal-description`,badgeLabel:`Modal`,releaseStage:`pre-release`,fields:{resource:Ne},section:We,scaling:`invoke`,details:e=>{let{modalAppName:t,modalFunctionName:n,modalEnvironment:r,modalWorkspaceId:i,modalAppVersion:a}=ae(e);return[{labelKey:`workers.modal-app-name-label`,value:t},{labelKey:`workers.modal-function-name-label`,value:n},{labelKey:`workers.modal-environment-label`,value:r},{labelKey:`workers.modal-workspace-id-label`,value:i},{labelKey:`workers.modal-version-label`,value:a}]}}},Ge=e=>{var t;return!!e&&!!((t=Z[e])!=null&&t.section)},Ke={lambda:Z.lambda.templates,agentcore:Z.agentcore.templates,"cloud-run":Z[`cloud-run`].templates,modal:void 0},qe=new Map(X.flatMap(e=>[[Z[e].providerType,e],[e,e]])),Q=e=>e===void 0?void 0:qe.get(e),Je=e=>{throw Error(`No case for compute provider: ${String(e)}`)},$=e=>Object.entries((e==null?void 0:e.scalingGroups)??{}).map(([e,t])=>{var n;return{name:e,regionIds:((t==null?void 0:t.regionIds)??[]).filter(Boolean),providerType:(t==null?void 0:t.providerType)??(t==null||(n=t.provider)==null?void 0:n.type),group:t}}),Ye=e=>$(e).some(({regionIds:e})=>e.length>0),Xe=(e,t)=>{let n=$(e),r=n.filter(({regionIds:e})=>e.length===0);return t.map(({regionId:e,role:t=`replica`,label:i})=>{let a=i??e,o=n.filter(({regionIds:t})=>t.includes(e));return o.length?{regionId:e,label:a,role:t,match:`region`,groups:o}:r.length?{regionId:e,label:a,role:t,match:`catch-all`,groups:r}:{regionId:e,label:a,role:t,match:`none`,groups:[]}})},Ze=e=>{let t=Q(e);return t?P(Z[t].labelKey):e},Qe=e=>{let t=Q(e);return t?Z[t].badgeLabel:e},$e=e=>{let t=[[36e5,`h`],[6e4,`m`],[1e3,`s`]].find(([t])=>e>=t&&e%t===0);return t?`${e/t[0]}${t[1]}`:`${e}ms`},et=[],tt=e=>(e==null?void 0:e.regions)??et,nt=e=>Object.fromEntries(((e==null?void 0:e.providers)??[]).filter(({credentials:e})=>!!e).map(({value:e,credentials:t})=>[e,t])),rt=(e,t)=>{var n;let r=e==null||(n=e.providers)==null||(n=n.find(({value:e})=>e===t))==null?void 0:n.deployRegions;return r?[...r]:void 0};export{J as _,Qe as a,V as b,Ye as c,X as d,Q as f,Y as g,Je as h,Ze as i,Xe as l,Ge as m,nt as n,$e as o,Ke as p,rt as r,$ as s,tt as t,Z as u,Ie as v,K as y};