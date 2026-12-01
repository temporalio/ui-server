import{A as e,Bt as t,H as n,I as r,Jt as i,L as a,P as o,Vt as s,Y as c,a as l,dt as u,gt as d,lt as f,mt as p,qt as m,rt as h,ut as g,yt as _,z as v}from"./CI15fvGn.js";import"./B8UK1oE5.js";import{t as y}from"./BqMjjDiy.js";import{t as b}from"./roVqVBj9.js";import{Wt as x,gt as S,nt as C,ut as w}from"./wC4xJ5Gg.js";import{t as T}from"./BOdSC-Jx.js";import{t as E}from"./BOTWAs5a.js";import{n as D,t as O}from"./Cy4NGwYm.js";import{t as k}from"./BNpAz04E.js";import{t as A}from"./BnNdl1Ea.js";import{t as j}from"./CJaS6KtO.js";var M=`# Terraform AWS IAM Role Module for Serverless Workers on Bedrock AgentCore.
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
`,N=`# Terraform GCP Service Account Module for Cloud Run Serverless Workers.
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
`,P=`# Terraform AWS IAM Role Module for Serverless Workers.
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
`,F=`AWSTemplateFormatVersion: '2010-09-09'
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
`,I=`AWSTemplateFormatVersion: '2010-09-09'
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
`,L=`https://github.com/temporalio/terraform-modules/tree/main/modules/serverless-workers`,R=v(`<div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div>`);function z(e,o){s(o,!0);let d=l(o,`values`,15);var p=R(),g=f(p);{let e=_(()=>o.fieldId(`agentCoreEndpointArn`)),t=_(()=>o.fieldId(`agentCoreEndpointArn`)),n=_(()=>T(`workers.agentcore-endpoint-arn-label`)),r=_(()=>{var e;return((e=o.errors.agentCoreEndpointArn)==null?void 0:e[0])||T(`workers.agentcore-endpoint-arn-hint`)}),i=_(()=>{var e;return!!((e=o.errors.agentCoreEndpointArn)!=null&&e[0])}),a=_(()=>T(`workers.agentcore-endpoint-arn-placeholder`));E(g,{get id(){return c(e)},get name(){return c(t)},spellcheck:!1,get label(){return c(n)},get hintText(){return c(r)},get error(){return c(i)},get placeholder(){return c(a)},required:!0,class:`flex-1`,get value(){return d().agentCoreEndpointArn},set value(e){d(d().agentCoreEndpointArn=e,!0)}})}var v=u(g,2);b(v,{variant:`tertiary`,type:`button`,href:`https://console.aws.amazon.com/bedrock-agentcore`,target:`_blank`,get TrailingIcon(){return S},children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.open-agentcore-console`)]),a(e,i)},$$slots:{default:!0}}),i(p),a(e,p),t()}var B=(e,t,n)=>{let r=(n??``).split(`,`).map(e=>e.trim()).filter(Boolean);if(!r.length)return e;let i=r.map(e=>`    "${e}",`).join(`
`);return e.replace(RegExp(`(${t}\\s*=\\s*\\[)[^\\]]*(\\])`),(e,t,n)=>`${t}\n${i}\n  ${n}`)},ee=(e,{externalId:t,lambdaArn:n,agentCoreEndpointArn:r})=>{let i=e;return t&&(i=i.replace(/(external_id\s*=\s*)"[^"]*"/,(e,n)=>`${n}"${t}"`)),i=B(i,`lambda_function_arns`,n),i=B(i,`agent_runtime_arns`,r),i},V=v(`<div class="-mt-8 flex flex-col gap-3 pt-3"><!></div>`);function H(n,r){s(r,!0);let o=l(r,`open`,15,!1);j(n,{get Icon(){return C},get title(){return r.title},class:`rounded-lg border-0 bg-surface-secondary [&>div>button:hover>div>svg:last-child]:bg-interactive-tertiary-hover [&>div>button:hover]:bg-transparent [&>div>button>div>svg:last-child]:-m-1 [&>div>button>div>svg:last-child]:box-content [&>div>button>div>svg:last-child]:rounded [&>div>button>div>svg:last-child]:p-1 [&_h3]:text-sm`,get open(){return o()},set open(e){o(e)},children:(t,n)=>{var o=V(),s=f(o);e(s,()=>r.children),i(o),a(t,o)},$$slots:{default:!0}}),t()}var U=v(`<!> <!>`,1),te=v(`<p class="text-sm text-secondary"> </p> <div class="flex flex-wrap items-center gap-4"><!> <!></div>`,1),ne=v(`<p class="text-sm text-secondary"> <!> </p> <!>`,1),re=v(`<div class="flex flex-col gap-4"><!> <!> <!></div>`);function W(e,v){s(v,!0);let x=l(v,`values`,15),C=l(v,`terraformModuleHref`,3,L),w={lambda:{parameter:`LambdaFunctionARNs`,field:`lambdaArn`},agentcore:{parameter:`AgentRuntimeArns`,field:`agentCoreEndpointArn`},"cloud-run":void 0},k=_(()=>w[v.provider]),j=_(()=>v.templates===null||v.templates===void 0?void 0:v.templates.cloudFormation),M=_(()=>(c(j)===null||c(j)===void 0?void 0:c(j).template)??``),N=_(()=>ee((v.templates===null||v.templates===void 0?void 0:v.templates.terraform)??``,{externalId:x().roleExternalId,lambdaArn:x().lambdaArn,agentCoreEndpointArn:x().agentCoreEndpointArn})),P=_(()=>{let e=c(j)===null||c(j)===void 0?void 0:c(j).url;if(!e)return`https://console.aws.amazon.com/cloudformation/`;let t=[`templateURL=${encodeURIComponent(e)}`];x().roleExternalId&&t.push(`param_AssumeRoleExternalId=${encodeURIComponent(x().roleExternalId)}`);let n=c(k)&&x()[c(k).field];return c(k)&&n&&t.push(`param_${c(k).parameter}=${encodeURIComponent(n)}`),`https://console.aws.amazon.com/cloudformation/home#/stacks/create/review?${t.join(`&`)}`}),F=d(!1),I=d(`cloudformation`);function R(){let e=new Blob([c(M)],{type:`text/yaml`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=(c(j)===null||c(j)===void 0?void 0:c(j).fileName)??`template.yaml`,n.click(),URL.revokeObjectURL(t)}var z=re(),B=f(z);{let e=_(()=>v.fieldId(`iamRoleArn`)),t=_(()=>v.fieldId(`iamRoleArn`)),n=_(()=>T(`workers.iam-role-label`)),r=_(()=>{var e;return((e=v.errors.iamRoleArn)==null?void 0:e[0])||T(`workers.iam-role-hint`)}),i=_(()=>{var e;return!!((e=v.errors.iamRoleArn)!=null&&e[0])}),a=_(()=>T(`workers.iam-role-placeholder`));E(B,{get id(){return c(e)},get name(){return c(t)},spellcheck:!1,get label(){return c(n)},get hintText(){return c(r)},get error(){return c(i)},get placeholder(){return c(a)},required:!0,get value(){return x().iamRoleArn},set value(e){x(x().iamRoleArn=e,!0)}})}var V=u(B,2);{let e=_(()=>v.fieldId(`roleExternalId`)),t=_(()=>v.fieldId(`roleExternalId`)),n=_(()=>T(`workers.external-id-label`)),r=_(()=>{var e;return((e=v.errors.roleExternalId)==null?void 0:e[0])||T(`workers.external-id-hint`)}),i=_(()=>{var e;return!!((e=v.errors.roleExternalId)!=null&&e[0])}),a=_(()=>T(`workers.external-id-placeholder`));E(V,{get id(){return c(e)},get name(){return c(t)},get label(){return c(n)},get hintText(){return c(r)},get error(){return c(i)},get placeholder(){return c(a)},required:!0,get value(){return x().roleExternalId},set value(e){x(x().roleExternalId=e,!0)}})}var W=u(V,2);{let e=_(()=>T(`workers.no-role-prompt`));H(W,{get title(){return c(e)},get open(){return c(F)},set open(e){p(F,e,!0)},children:(e,t)=>{var s=U(),l=g(s);O(l,{children:(e,t)=>{var i=U(),o=g(i);{let e=_(()=>c(I)===`cloudformation`);D(o,{variant:`tertiary`,size:`sm`,get active(){return c(e)},onclick:()=>p(I,`cloudformation`),children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.cfn-tab`)]),a(e,i)},$$slots:{default:!0}})}var s=u(o,2);{let e=_(()=>c(I)===`terraform`);D(s,{variant:`tertiary`,size:`sm`,get active(){return c(e)},onclick:()=>p(I,`terraform`),children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.terraform-tab`)]),a(e,i)},$$slots:{default:!0}})}a(e,i)},$$slots:{default:!0}});var d=u(l,2),v=e=>{var t=te(),o=g(t),s=f(o,!0);i(o);var l=u(o,2),d=f(l);b(d,{variant:`tertiary`,size:`sm`,get href(){return c(P)},target:`_blank`,get TrailingIcon(){return S},children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.launch-stack`)]),a(e,i)},$$slots:{default:!0}});var p=u(d,2);b(p,{variant:`tertiary`,size:`sm`,onclick:R,children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.download-template`)]),a(e,i)},$$slots:{default:!0}}),i(l),h(e=>r(s,e),[()=>T(`workers.launch-stack-description`)]),a(e,t)},x=e=>{var t=ne(),o=g(t),s=f(o,!0),l=u(s);y(l,{get href(){return C()},newTab:!0,children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.terraform-iam-module-link`)]),a(e,i)},$$slots:{default:!0}});var d=u(l,1,!0);i(o);var p=u(o,2);{let e=_(()=>T(`workers.terraform-iam-module-link`)),t=_(()=>T(`workers.copy-snippet`)),n=_(()=>T(`workers.copied`));A(p,{get content(){return c(N)},language:`text`,maxHeight:300,copyable:!0,get label(){return c(e)},get copyIconTitle(){return c(t)},get copySuccessIconTitle(){return c(n)}})}h((e,t)=>{r(s,e),r(d,t)},[()=>T(`workers.terraform-description-before`),()=>T(`workers.terraform-description-after`)]),a(e,t)};o(d,e=>{c(I)===`cloudformation`?e(v):e(x,-1)}),a(e,s)},$$slots:{default:!0}})}i(z),a(e,z),t()}var ie=`"__TEMPORAL_GCP_PROJECT_ID__"`,ae=`<YOUR-GCP-PROJECT-ID>`,G=`<REPLACE-WITH-IMPERSONATOR-SERVICE-ACCOUNT-EMAIL>`,K=e=>e.replaceAll("${",()=>"$${").replaceAll(`%{`,()=>`%%{`);function q(e,t){let n=K(t||ae);return e.replaceAll(ie,()=>JSON.stringify(n))}function oe(e){return e.includes(G)}var se=v(`<p class="text-sm text-warning"> </p>`),ce=v(`<p class="text-sm text-secondary"> <!> </p> <!> <!> <p class="text-sm text-secondary"> </p>`,1),le=v(`<div class="flex flex-col gap-4"><!> <!></div>`);function ue(e,v){s(v,!0);let b=l(v,`values`,15),x=_(()=>q((v.templates===null||v.templates===void 0?void 0:v.templates.terraform)??``,b().gcpProject)),S=_(()=>oe(c(x))),C=d(!1);var w=le(),D=f(w);{let e=_(()=>v.fieldId(`gcpServiceAccount`)),t=_(()=>v.fieldId(`gcpServiceAccount`)),n=_(()=>T(`workers.gcp-service-account-label`)),r=_(()=>{var e;return((e=v.errors.gcpServiceAccount)==null?void 0:e[0])||T(`workers.gcp-service-account-hint`)}),i=_(()=>{var e;return!!((e=v.errors.gcpServiceAccount)!=null&&e[0])}),a=_(()=>T(`workers.gcp-service-account-placeholder`));E(D,{get id(){return c(e)},get name(){return c(t)},get label(){return c(n)},get hintText(){return c(r)},get error(){return c(i)},get placeholder(){return c(a)},required:!0,get value(){return b().gcpServiceAccount},set value(e){b(b().gcpServiceAccount=e,!0)}})}var O=u(D,2);{let e=_(()=>T(`workers.cloud-run-setup-prompt`));H(O,{get title(){return c(e)},get open(){return c(C)},set open(e){p(C,e,!0)},children:(e,t)=>{var s=ce(),l=g(s),d=f(l,!0),p=u(d);y(p,{href:`https://github.com/temporalio/terraform-modules/tree/main/modules/serverless-workers/gcp/cloud-run`,newTab:!0,children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.cloud-run-terraform-module-link`)]),a(e,i)},$$slots:{default:!0}});var v=u(p,1,!0);i(l);var b=u(l,2),C=e=>{var t=se(),n=f(t,!0);i(t),h(e=>r(n,e),[()=>T(`workers.cloud-run-impersonator-warning`)]),a(e,t)};o(b,e=>{c(S)&&e(C)});var w=u(b,2);{let e=_(()=>T(`workers.cloud-run-terraform-module-link`)),t=_(()=>T(`workers.copy-snippet`)),n=_(()=>T(`workers.copied`));A(w,{get content(){return c(x)},language:`text`,maxHeight:300,copyable:!0,get label(){return c(e)},get copyIconTitle(){return c(t)},get copySuccessIconTitle(){return c(n)}})}var E=u(w,2),D=f(E,!0);i(E),h((e,t,n)=>{r(d,e),r(v,t),r(D,n)},[()=>T(`workers.cloud-run-terraform-description-before`),()=>T(`workers.cloud-run-terraform-description-after`),()=>T(`workers.cloud-run-invoker-handoff`)]),a(e,s)},$$slots:{default:!0}})}i(w),a(e,w),t()}var J=`africa-south1.asia-east1.asia-east2.asia-northeast1.asia-northeast2.asia-northeast3.asia-south1.asia-south2.asia-southeast1.asia-southeast2.australia-southeast1.australia-southeast2.europe-central2.europe-north1.europe-southwest1.europe-west1.europe-west2.europe-west3.europe-west4.europe-west6.europe-west8.europe-west9.europe-west10.europe-west12.me-central1.me-central2.me-west1.northamerica-northeast1.northamerica-northeast2.northamerica-south1.southamerica-east1.southamerica-west1.us-central1.us-east1.us-east4.us-east5.us-south1.us-west1.us-west2.us-west3.us-west4`.split(`.`),de=v(`<div class="flex flex-col gap-4"><!> <!> <div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div></div>`);function fe(e,o){s(o,!0);let d=l(o,`values`,15),p=l(o,`deployRegions`,19,()=>[...J]);var g=de(),v=f(g);{let e=_(()=>o.fieldId(`gcpProject`)),t=_(()=>o.fieldId(`gcpProject`)),n=_(()=>T(`workers.gcp-project-label`)),r=_(()=>{var e;return(e=o.errors.gcpProject)==null?void 0:e[0]}),i=_(()=>{var e;return!!((e=o.errors.gcpProject)!=null&&e[0])}),a=_(()=>T(`workers.gcp-project-placeholder`));E(v,{get id(){return c(e)},get name(){return c(t)},get label(){return c(n)},get hintText(){return c(r)},get error(){return c(i)},get placeholder(){return c(a)},required:!0,get value(){return d().gcpProject},set value(e){d(d().gcpProject=e,!0)}})}var y=u(v,2);{let e=_(()=>o.fieldId(`gcpRegion`)),t=_(()=>o.fieldId(`gcpRegion`)),n=_(()=>T(`workers.gcp-region-label`)),r=_(()=>T(`workers.gcp-region-hint`)),i=_(()=>T(`workers.gcp-region-placeholder`)),a=_(()=>T(`common.no-results`)),s=_(()=>{var e;return!((e=o.errors.gcpRegion)!=null&&e[0])}),l=_(()=>{var e;return(e=o.errors.gcpRegion)==null?void 0:e[0]});k(y,{get id(){return c(e)},get name(){return c(t)},get label(){return c(n)},get hintText(){return c(r)},get placeholder(){return c(i)},get options(){return p()},get noResultsText(){return c(a)},get valid(){return c(s)},get error(){return c(l)},allowCustomValue:!0,showChevron:!0,required:!0,get value(){return d().gcpRegion},set value(e){d(d().gcpRegion=e,!0)}})}var x=u(y,2),C=f(x);{let e=_(()=>o.fieldId(`gcpWorkerPool`)),t=_(()=>o.fieldId(`gcpWorkerPool`)),n=_(()=>T(`workers.gcp-worker-pool-label`)),r=_(()=>{var e;return(e=o.errors.gcpWorkerPool)==null?void 0:e[0]}),i=_(()=>{var e;return!!((e=o.errors.gcpWorkerPool)!=null&&e[0])}),a=_(()=>T(`workers.gcp-worker-pool-placeholder`));E(C,{get id(){return c(e)},get name(){return c(t)},get label(){return c(n)},get hintText(){return c(r)},get error(){return c(i)},get placeholder(){return c(a)},required:!0,class:`flex-1`,get value(){return d().gcpWorkerPool},set value(e){d(d().gcpWorkerPool=e,!0)}})}var w=u(C,2);b(w,{variant:`tertiary`,type:`button`,href:`https://console.cloud.google.com/run/worker-pools`,target:`_blank`,get TrailingIcon(){return S},children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.open-cloud-run-console`)]),a(e,i)},$$slots:{default:!0}}),i(x),i(g),a(e,g),t()}var pe=v(`<div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div>`);function me(e,o){s(o,!0);let d=l(o,`values`,15);var p=pe(),g=f(p);{let e=_(()=>o.fieldId(`lambdaArn`)),t=_(()=>o.fieldId(`lambdaArn`)),n=_(()=>T(`workers.lambda-arn-label`)),r=_(()=>{var e;return(e=o.errors.lambdaArn)==null?void 0:e[0]}),i=_(()=>{var e;return!!((e=o.errors.lambdaArn)!=null&&e[0])});E(g,{get id(){return c(e)},get name(){return c(t)},spellcheck:!1,get label(){return c(n)},get hintText(){return c(r)},get error(){return c(i)},get placeholder(){return o.resourcePlaceholder},required:!0,class:`flex-1`,get value(){return d().lambdaArn},set value(e){d(d().lambdaArn=e,!0)}})}var v=u(g,2);b(v,{variant:`tertiary`,type:`button`,href:`https://console.aws.amazon.com/lambda`,target:`_blank`,get TrailingIcon(){return S},children:(e,t)=>{m();var i=n();h(e=>r(i,e),[()=>T(`workers.open-lambda-console`)]),a(e,i)},$$slots:{default:!0}}),i(p),a(e,p),t()}var Y=[`lambda`,`agentcore`,`cloud-run`],X={lambda:{value:`lambda`,providerType:`aws-lambda`,icon:x,labelKey:`workers.provider-lambda`,descriptionKey:`workers.provider-lambda-description`,badgeLabel:`Lambda`,releaseStage:`public-preview`,templates:{terraform:P,cloudFormation:{template:I,fileName:`temporal-worker-role.yaml`}},terraformModuleHref:`${L}/aws/lambda`,fields:{resource:me,access:W},scaling:`invoke`},agentcore:{value:`agentcore`,providerType:`aws-agentcore`,icon:x,labelKey:`workers.provider-agentcore`,descriptionKey:`workers.provider-agentcore-description`,badgeLabel:`AgentCore`,releaseStage:`pre-release`,templates:{terraform:M,cloudFormation:{template:F,fileName:`temporal-agentcore-role.yaml`}},terraformModuleHref:`${L}/aws/agentcore`,fields:{resource:z,access:W},scaling:`invoke`},"cloud-run":{value:`cloud-run`,providerType:`gcp-cloud-run`,icon:w,labelKey:`workers.provider-cloud-run`,descriptionKey:`workers.provider-cloud-run-description`,badgeLabel:`Cloud Run`,releaseStage:`public-preview`,templates:{terraform:N},fields:{resource:fe,access:ue},scaling:`replicas`}},he={lambda:X.lambda.templates,agentcore:X.agentcore.templates,"cloud-run":X[`cloud-run`].templates},Z=new Map(Y.flatMap(e=>[[X[e].providerType,e],[e,e]])),Q=e=>e===void 0?void 0:Z.get(e),ge=e=>{throw Error(`No case for compute provider: ${String(e)}`)},$=e=>Object.entries((e==null?void 0:e.scalingGroups)??{}).map(([e,t])=>{var n;return{name:e,regionIds:((t==null?void 0:t.regionIds)??[]).filter(Boolean),providerType:(t==null?void 0:t.providerType)??(t==null||(n=t.provider)==null?void 0:n.type),group:t}}),_e=e=>$(e).some(({regionIds:e})=>e.length>0),ve=(e,t)=>{let n=$(e),r=n.filter(({regionIds:e})=>e.length===0);return t.map(({regionId:e,role:t=`replica`,label:i})=>{let a=i??e,o=n.filter(({regionIds:t})=>t.includes(e));return o.length?{regionId:e,label:a,role:t,match:`region`,groups:o}:r.length?{regionId:e,label:a,role:t,match:`catch-all`,groups:r}:{regionId:e,label:a,role:t,match:`none`,groups:[]}})},ye=e=>{let t=Q(e);return t?T(X[t].labelKey):e},be=e=>{let t=Q(e);return t?X[t].badgeLabel:e},xe=e=>{let t=[[36e5,`h`],[6e4,`m`],[1e3,`s`]].find(([t])=>e>=t&&e%t===0);return t?`${e/t[0]}${t[1]}`:`${e}ms`},Se=[],Ce=e=>(e==null?void 0:e.regions)??Se,we=(e,t)=>{var n;let r=e==null||(n=e.providers)==null||(n=n.find(({value:e})=>e===t))==null?void 0:n.deployRegions;return r?[...r]:void 0};export{xe as a,ve as c,Q as d,he as f,L as h,be as i,X as l,J as m,we as n,$ as o,ge as p,ye as r,_e as s,Ce as t,Y as u};