import{$ as e,B as t,C as n,F as r,Ht as i,Jt as a,L as o,P as s,R as c,S as l,U as u,Vt as d,X as f,Yt as p,_t as m,a as h,bt as g,dt as _,ft as v,ht as y,it as b,j as x,k as S,ut as C,z as w}from"./C8w7rVtI.js";import"./B8UK1oE5.js";import{n as T}from"./CDTnH3rw.js";import{t as E}from"./BpPy8Ghs.js";import{t as D}from"./BnwWfEUw.js";import{t as O}from"./Dj808DWA.js";import{St as k,Xt as A,ct as j,et as M,gt as N}from"./BVy5mrYR.js";import{t as P}from"./DcYq3NoH.js";import{t as F}from"./e4Ov3kOf.js";import{n as I,t as ee}from"./D7jCTiWN.js";import{t as L}from"./Bpd1t8OV.js";import{t as R}from"./COZYCM5W.js";import{t as z}from"./DRAqnom1.js";import{t as B}from"./BLCa_qcI.js";import{t as te}from"./ua79PSCM.js";import{c as ne,l as re,s as ie,u as ae}from"./DnDhZvk1.js";import{t as oe}from"./DK5Gyh9U.js";var se=`# Terraform AWS IAM Role Module for Serverless Workers on Bedrock AgentCore.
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
`,V=`https://github.com/temporalio/terraform-modules/tree/main/modules/serverless-workers`,fe=t(`<div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div>`);function pe(e,t){i(t,!0);let n=h(t,`values`,15);var r=fe(),s=C(r);{let e=g(()=>t.fieldId(`agentCoreEndpointArn`)),r=g(()=>t.fieldId(`agentCoreEndpointArn`)),i=g(()=>P(`workers.agentcore-endpoint-arn-label`)),a=g(()=>{var e;return((e=t.errors.agentCoreEndpointArn)==null?void 0:e[0])||P(`workers.agentcore-endpoint-arn-hint`)}),o=g(()=>{var e;return!!((e=t.errors.agentCoreEndpointArn)!=null&&e[0])}),c=g(()=>P(`workers.agentcore-endpoint-arn-placeholder`));F(s,{get id(){return f(e)},get name(){return f(r)},spellcheck:!1,get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(c)},required:!0,class:`flex-1`,get value(){return n().agentCoreEndpointArn},set value(e){n(n().agentCoreEndpointArn=e,!0)}})}var l=v(s,2);O(l,{variant:`tertiary`,type:`button`,href:`https://console.aws.amazon.com/bedrock-agentcore`,target:`_blank`,get TrailingIcon(){return k},children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.open-agentcore-console`)]),c(e,n)},$$slots:{default:!0}}),p(r),c(e,r),d()}var H=(e,t,n)=>{let r=(n??``).split(`,`).map(e=>e.trim()).filter(Boolean);if(!r.length)return e;let i=r.map(e=>`    "${e}",`).join(`
`);return e.replace(RegExp(`(${t}\\s*=\\s*\\[)[^\\]]*(\\])`),(e,t,n)=>`${t}\n${i}\n  ${n}`)},me=(e,{externalId:t,lambdaArn:n,agentCoreEndpointArn:r})=>{let i=e;return t&&(i=i.replace(/(external_id\s*=\s*)"[^"]*"/,(e,n)=>`${n}"${t}"`)),i=H(i,`lambda_function_arns`,n),i=H(i,`agent_runtime_arns`,r),i},he=t(`<div class="-mt-8 flex flex-col gap-3 pt-3"><!></div>`);function U(e,t){i(t,!0);let n=h(t,`open`,15,!1);oe(e,{get Icon(){return j},get title(){return t.title},class:`rounded-lg border-0 bg-surface-secondary [&>div>button:hover>div>svg:last-child]:bg-interactive-tertiary-hover [&>div>button:hover]:bg-transparent [&>div>button>div>svg:last-child]:-m-1 [&>div>button>div>svg:last-child]:box-content [&>div>button>div>svg:last-child]:rounded [&>div>button>div>svg:last-child]:p-1 [&_h3]:text-sm`,get open(){return n()},set open(e){n(e)},children:(e,n)=>{var r=he(),i=C(r);x(i,()=>t.children),p(r),c(e,r)},$$slots:{default:!0}}),d()}var W=t(`<!> <!>`,1),ge=t(`<p class="text-sm text-secondary"> </p> <div class="flex flex-wrap items-center gap-4"><!> <!></div>`,1),_e=t(`<p class="text-sm text-secondary"> <!> </p> <!>`,1),ve=t(`<div class="flex flex-col gap-4"><!> <!> <!></div>`);function G(e,t){i(t,!0);let n=h(t,`values`,15),s=h(t,`terraformModuleHref`,3,V),l={lambda:{parameter:`LambdaFunctionARNs`,field:`lambdaArn`},agentcore:{parameter:`AgentRuntimeArns`,field:`agentCoreEndpointArn`},"cloud-run":void 0,modal:void 0},x=g(()=>l[t.provider]),S=g(()=>t.templates===null||t.templates===void 0?void 0:t.templates.cloudFormation),w=g(()=>(f(S)===null||f(S)===void 0?void 0:f(S).template)??``),T=g(()=>me((t.templates===null||t.templates===void 0?void 0:t.templates.terraform)??``,{externalId:n().roleExternalId,lambdaArn:n().lambdaArn,agentCoreEndpointArn:n().agentCoreEndpointArn})),D=g(()=>{let e=f(S)===null||f(S)===void 0?void 0:f(S).url;if(!e)return`https://console.aws.amazon.com/cloudformation/`;let t=[`templateURL=${encodeURIComponent(e)}`];n().roleExternalId&&t.push(`param_AssumeRoleExternalId=${encodeURIComponent(n().roleExternalId)}`);let r=f(x)&&n()[f(x).field];return f(x)&&r&&t.push(`param_${f(x).parameter}=${encodeURIComponent(r)}`),`https://console.aws.amazon.com/cloudformation/home#/stacks/create/review?${t.join(`&`)}`}),A=m(!1),j=m(`cloudformation`);function M(){let e=new Blob([f(w)],{type:`text/yaml`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=(f(S)===null||f(S)===void 0?void 0:f(S).fileName)??`template.yaml`,n.click(),URL.revokeObjectURL(t)}var N=ve(),L=C(N);{let e=g(()=>t.fieldId(`iamRoleArn`)),r=g(()=>t.fieldId(`iamRoleArn`)),i=g(()=>P(`workers.iam-role-label`)),a=g(()=>{var e;return((e=t.errors.iamRoleArn)==null?void 0:e[0])||P(`workers.iam-role-hint`)}),o=g(()=>{var e;return!!((e=t.errors.iamRoleArn)!=null&&e[0])}),s=g(()=>P(`workers.iam-role-placeholder`));F(L,{get id(){return f(e)},get name(){return f(r)},spellcheck:!1,get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,get value(){return n().iamRoleArn},set value(e){n(n().iamRoleArn=e,!0)}})}var R=v(L,2);{let e=g(()=>t.fieldId(`roleExternalId`)),r=g(()=>t.fieldId(`roleExternalId`)),i=g(()=>P(`workers.external-id-label`)),a=g(()=>{var e;return((e=t.errors.roleExternalId)==null?void 0:e[0])||P(`workers.external-id-hint`)}),o=g(()=>{var e;return!!((e=t.errors.roleExternalId)!=null&&e[0])}),s=g(()=>P(`workers.external-id-placeholder`));F(R,{get id(){return f(e)},get name(){return f(r)},get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,get value(){return n().roleExternalId},set value(e){n(n().roleExternalId=e,!0)}})}var z=v(R,2);{let e=g(()=>P(`workers.no-role-prompt`));U(z,{get title(){return f(e)},get open(){return f(A)},set open(e){y(A,e,!0)},children:(e,t)=>{var n=W(),i=_(n);ee(i,{children:(e,t)=>{var n=W(),r=_(n);{let e=g(()=>f(j)===`cloudformation`);I(r,{variant:`tertiary`,size:`sm`,get active(){return f(e)},onclick:()=>y(j,`cloudformation`),children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.cfn-tab`)]),c(e,n)},$$slots:{default:!0}})}var i=v(r,2);{let e=g(()=>f(j)===`terraform`);I(i,{variant:`tertiary`,size:`sm`,get active(){return f(e)},onclick:()=>y(j,`terraform`),children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.terraform-tab`)]),c(e,n)},$$slots:{default:!0}})}c(e,n)},$$slots:{default:!0}});var l=v(i,2),d=e=>{var t=ge(),n=_(t),r=C(n,!0);p(n);var i=v(n,2),s=C(i);O(s,{variant:`tertiary`,size:`sm`,get href(){return f(D)},target:`_blank`,get TrailingIcon(){return k},children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.launch-stack`)]),c(e,n)},$$slots:{default:!0}});var l=v(s,2);O(l,{variant:`tertiary`,size:`sm`,onclick:M,children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.download-template`)]),c(e,n)},$$slots:{default:!0}}),p(i),b(e=>o(r,e),[()=>P(`workers.launch-stack-description`)]),c(e,t)},m=e=>{var t=_e(),n=_(t),r=C(n,!0),i=v(r);E(i,{get href(){return s()},newTab:!0,children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.terraform-iam-module-link`)]),c(e,n)},$$slots:{default:!0}});var l=v(i,1,!0);p(n);var d=v(n,2);{let e=g(()=>P(`workers.terraform-iam-module-link`)),t=g(()=>P(`workers.copy-snippet`)),n=g(()=>P(`workers.copied`));B(d,{get content(){return f(T)},language:`text`,maxHeight:300,copyable:!0,get label(){return f(e)},get copyIconTitle(){return f(t)},get copySuccessIconTitle(){return f(n)}})}b((e,t)=>{o(r,e),o(l,t)},[()=>P(`workers.terraform-description-before`),()=>P(`workers.terraform-description-after`)]),c(e,t)};r(l,e=>{f(j)===`cloudformation`?e(d):e(m,-1)}),c(e,n)},$$slots:{default:!0}})}p(N),c(e,N),d()}var ye=`"__TEMPORAL_GCP_PROJECT_ID__"`,be=`<YOUR-GCP-PROJECT-ID>`,xe=`<REPLACE-WITH-IMPERSONATOR-SERVICE-ACCOUNT-EMAIL>`,Se=e=>e.replaceAll("${",()=>"$${").replaceAll(`%{`,()=>`%%{`);function Ce(e,t){let n=Se(t||be);return e.replaceAll(ye,()=>JSON.stringify(n))}function we(e){return e.includes(xe)}var Te=t(`<p class="text-sm text-warning"> </p>`),Ee=t(`<p class="text-sm text-secondary"> <!> </p> <!> <!> <p class="text-sm text-secondary"> </p>`,1),De=t(`<div class="flex flex-col gap-4"><!> <!></div>`);function Oe(e,t){i(t,!0);let n=h(t,`values`,15),s=g(()=>Ce((t.templates===null||t.templates===void 0?void 0:t.templates.terraform)??``,n().gcpProject)),l=g(()=>we(f(s))),x=m(!1);var S=De(),w=C(S);{let e=g(()=>t.fieldId(`gcpServiceAccount`)),r=g(()=>t.fieldId(`gcpServiceAccount`)),i=g(()=>P(`workers.gcp-service-account-label`)),a=g(()=>{var e;return((e=t.errors.gcpServiceAccount)==null?void 0:e[0])||P(`workers.gcp-service-account-hint`)}),o=g(()=>{var e;return!!((e=t.errors.gcpServiceAccount)!=null&&e[0])}),s=g(()=>P(`workers.gcp-service-account-placeholder`));F(w,{get id(){return f(e)},get name(){return f(r)},get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,get value(){return n().gcpServiceAccount},set value(e){n(n().gcpServiceAccount=e,!0)}})}var T=v(w,2);{let e=g(()=>P(`workers.cloud-run-setup-prompt`));U(T,{get title(){return f(e)},get open(){return f(x)},set open(e){y(x,e,!0)},children:(e,t)=>{var n=Ee(),i=_(n),d=C(i,!0),m=v(d);E(m,{href:`https://github.com/temporalio/terraform-modules/tree/main/modules/serverless-workers/gcp/cloud-run`,newTab:!0,children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.cloud-run-terraform-module-link`)]),c(e,n)},$$slots:{default:!0}});var h=v(m,1,!0);p(i);var y=v(i,2),x=e=>{var t=Te(),n=C(t,!0);p(t),b(e=>o(n,e),[()=>P(`workers.cloud-run-impersonator-warning`)]),c(e,t)};r(y,e=>{f(l)&&e(x)});var S=v(y,2);{let e=g(()=>P(`workers.cloud-run-terraform-module-link`)),t=g(()=>P(`workers.copy-snippet`)),n=g(()=>P(`workers.copied`));B(S,{get content(){return f(s)},language:`text`,maxHeight:300,copyable:!0,get label(){return f(e)},get copyIconTitle(){return f(t)},get copySuccessIconTitle(){return f(n)}})}var w=v(S,2),T=C(w,!0);p(w),b((e,t,n)=>{o(d,e),o(h,t),o(T,n)},[()=>P(`workers.cloud-run-terraform-description-before`),()=>P(`workers.cloud-run-terraform-description-after`),()=>P(`workers.cloud-run-invoker-handoff`)]),c(e,n)},$$slots:{default:!0}})}p(S),c(e,S),d()}var K=`africa-south1.asia-east1.asia-east2.asia-northeast1.asia-northeast2.asia-northeast3.asia-south1.asia-south2.asia-southeast1.asia-southeast2.australia-southeast1.australia-southeast2.europe-central2.europe-north1.europe-southwest1.europe-west1.europe-west2.europe-west3.europe-west4.europe-west6.europe-west8.europe-west9.europe-west10.europe-west12.me-central1.me-central2.me-west1.northamerica-northeast1.northamerica-northeast2.northamerica-south1.southamerica-east1.southamerica-west1.us-central1.us-east1.us-east4.us-east5.us-south1.us-west1.us-west2.us-west3.us-west4`.split(`.`),ke=t(`<div class="flex flex-col gap-4"><!> <!> <div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div></div>`);function Ae(e,t){i(t,!0);let n=h(t,`values`,15),r=h(t,`deployRegions`,19,()=>[...K]);var s=ke(),l=C(s);{let e=g(()=>t.fieldId(`gcpProject`)),r=g(()=>t.fieldId(`gcpProject`)),i=g(()=>P(`workers.gcp-project-label`)),a=g(()=>{var e;return(e=t.errors.gcpProject)==null?void 0:e[0]}),o=g(()=>{var e;return!!((e=t.errors.gcpProject)!=null&&e[0])}),s=g(()=>P(`workers.gcp-project-placeholder`));F(l,{get id(){return f(e)},get name(){return f(r)},get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,get value(){return n().gcpProject},set value(e){n(n().gcpProject=e,!0)}})}var m=v(l,2);{let e=g(()=>t.fieldId(`gcpRegion`)),i=g(()=>t.fieldId(`gcpRegion`)),a=g(()=>P(`workers.gcp-region-label`)),o=g(()=>P(`workers.gcp-region-hint`)),s=g(()=>P(`workers.gcp-region-placeholder`)),c=g(()=>P(`common.no-results`)),l=g(()=>{var e;return!((e=t.errors.gcpRegion)!=null&&e[0])}),u=g(()=>{var e;return(e=t.errors.gcpRegion)==null?void 0:e[0]});R(m,{get id(){return f(e)},get name(){return f(i)},get label(){return f(a)},get hintText(){return f(o)},get placeholder(){return f(s)},get options(){return r()},get noResultsText(){return f(c)},get valid(){return f(l)},get error(){return f(u)},allowCustomValue:!0,showChevron:!0,required:!0,get value(){return n().gcpRegion},set value(e){n(n().gcpRegion=e,!0)}})}var _=v(m,2),y=C(_);{let e=g(()=>t.fieldId(`gcpWorkerPool`)),r=g(()=>t.fieldId(`gcpWorkerPool`)),i=g(()=>P(`workers.gcp-worker-pool-label`)),a=g(()=>{var e;return(e=t.errors.gcpWorkerPool)==null?void 0:e[0]}),o=g(()=>{var e;return!!((e=t.errors.gcpWorkerPool)!=null&&e[0])}),s=g(()=>P(`workers.gcp-worker-pool-placeholder`));F(y,{get id(){return f(e)},get name(){return f(r)},get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,class:`flex-1`,get value(){return n().gcpWorkerPool},set value(e){n(n().gcpWorkerPool=e,!0)}})}var x=v(y,2);O(x,{variant:`tertiary`,type:`button`,href:`https://console.cloud.google.com/run/worker-pools`,target:`_blank`,get TrailingIcon(){return k},children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.open-cloud-run-console`)]),c(e,n)},$$slots:{default:!0}}),p(_),p(s),c(e,s),d()}var q=t(`<div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div>`);function je(e,t){i(t,!0);let n=h(t,`values`,15);var r=q(),s=C(r);{let e=g(()=>t.fieldId(`lambdaArn`)),r=g(()=>t.fieldId(`lambdaArn`)),i=g(()=>P(`workers.lambda-arn-label`)),a=g(()=>{var e;return(e=t.errors.lambdaArn)==null?void 0:e[0]}),o=g(()=>{var e;return!!((e=t.errors.lambdaArn)!=null&&e[0])});F(s,{get id(){return f(e)},get name(){return f(r)},spellcheck:!1,get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return t.resourcePlaceholder},required:!0,class:`flex-1`,get value(){return n().lambdaArn},set value(e){n(n().lambdaArn=e,!0)}})}var l=v(s,2);O(l,{variant:`tertiary`,type:`button`,href:`https://console.aws.amazon.com/lambda`,target:`_blank`,get TrailingIcon(){return k},children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.open-lambda-console`)]),c(e,n)},$$slots:{default:!0}}),p(r),c(e,r),d()}var Me=t(`<div class="flex flex-col gap-4"><div class="flex flex-wrap items-start gap-4 [&amp;>:not(:first-child)]:mt-7"><!> <!></div> <!> <!> <!></div>`);function Ne(e,t){i(t,!0);let n=h(t,`values`,15);var r=Me(),s=C(r),l=C(s);{let e=g(()=>t.fieldId(`modalAppName`)),r=g(()=>t.fieldId(`modalAppName`)),i=g(()=>P(`workers.modal-app-name-label`)),a=g(()=>{var e;return((e=t.errors.modalAppName)==null?void 0:e[0])||P(`workers.modal-app-name-hint`)}),o=g(()=>{var e;return!!((e=t.errors.modalAppName)!=null&&e[0])}),s=g(()=>P(`workers.modal-app-name-placeholder`));F(l,{get id(){return f(e)},get name(){return f(r)},spellcheck:!1,get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,class:`min-w-[12rem] flex-1`,get value(){return n().modalAppName},set value(e){n(n().modalAppName=e,!0)}})}var m=v(l,2);O(m,{variant:`tertiary`,type:`button`,href:`https://modal.com/apps`,target:`_blank`,get TrailingIcon(){return k},children:(e,t)=>{a();var n=u();b(e=>o(n,e),[()=>P(`workers.open-modal-dashboard`)]),c(e,n)},$$slots:{default:!0}}),p(s);var _=v(s,2);{let e=g(()=>t.fieldId(`modalFunctionName`)),r=g(()=>t.fieldId(`modalFunctionName`)),i=g(()=>P(`workers.modal-function-name-label`)),a=g(()=>{var e;return((e=t.errors.modalFunctionName)==null?void 0:e[0])||P(`workers.modal-function-name-hint`)}),o=g(()=>{var e;return!!((e=t.errors.modalFunctionName)!=null&&e[0])}),s=g(()=>P(`workers.modal-function-name-placeholder`));F(_,{get id(){return f(e)},get name(){return f(r)},spellcheck:!1,get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,get value(){return n().modalFunctionName},set value(e){n(n().modalFunctionName=e,!0)}})}var y=v(_,2);{let e=g(()=>t.fieldId(`modalEnvironment`)),r=g(()=>t.fieldId(`modalEnvironment`)),i=g(()=>P(`workers.modal-environment-label`)),a=g(()=>{var e;return((e=t.errors.modalEnvironment)==null?void 0:e[0])||P(`workers.modal-environment-hint`)}),o=g(()=>{var e;return!!((e=t.errors.modalEnvironment)!=null&&e[0])}),s=g(()=>P(`workers.modal-environment-placeholder`));F(y,{get id(){return f(e)},get name(){return f(r)},spellcheck:!1,get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},get placeholder(){return f(s)},required:!0,get value(){return n().modalEnvironment},set value(e){n(n().modalEnvironment=e,!0)}})}var x=v(y,2);{let e=g(()=>t.fieldId(`modalAppVersion`)),r=g(()=>t.fieldId(`modalAppVersion`)),i=g(()=>P(`workers.modal-version-label`)),a=g(()=>{var e;return((e=t.errors.modalAppVersion)==null?void 0:e[0])||P(`workers.modal-version-hint`)}),o=g(()=>{var e;return!!((e=t.errors.modalAppVersion)!=null&&e[0])});F(x,{get id(){return f(e)},get name(){return f(r)},spellcheck:!1,get label(){return f(i)},get hintText(){return f(a)},get error(){return f(o)},placeholder:`0`,get value(){return n().modalAppVersion},set value(e){n(n().modalAppVersion=e,!0)}})}p(r),c(e,r),d()}var Pe={reveal:200,conceal:150,swap:150},J=e=>({duration:z.current?0:Pe[e]}),Fe=()=>z.current?`instant`:`smooth`,Ie=async t=>{await e();let n=t==null?void 0:t.querySelector(`[aria-invalid="true"], [role="alert"]`);n&&(n.scrollIntoView({block:`center`,behavior:Fe()}),n.getAttribute(`role`)!==`alert`&&n.focus({preventScroll:!0}))},Le=t(`<button type="button" class="rounded-sm text-sm text-secondary underline decoration-dotted underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-interactive-primary"> </button>`),Re=t(`<span class="text-sm text-secondary"> </span>`),ze=t(`<span class="text-sm text-secondary" aria-hidden="true">·</span> <!>`,1),Be=t(`<span class="inline-flex items-center gap-1"><span class="text-sm font-medium"> </span> <!></span>`),Ve=t(`<div class="ml-auto"><!></div>`),He=t(`<div class="rounded-lg border border-primary"><div class="flex min-h-12 items-center gap-2 rounded-t-lg border-b border-primary bg-surface-secondary px-4 py-2"><!> <!></div> <div><!></div></div>`);function Y(e,t){i(t,!0);let a=h(t,`showRole`,3,!1),u=h(t,`bodyClass`,3,``);var m=w(),y=_(m),E=e=>{var i=He(),d=C(i),m=C(d);s(m,()=>{var e;return(e=t.region)==null?void 0:e.id},e=>{var n=Be(),i=C(n),s=C(i,!0);p(i);var l=v(i,2),u=e=>{let n=g(()=>t.region.role===`replica`?P(`workers.region-role-replica`):P(`workers.region-role-primary`));var i=ze(),a=v(_(i),2),s=e=>{L(e,{get text(){return t.roleTooltip},top:!0,width:260,children:(e,t)=>{var r=Le(),i=C(r,!0);p(r),b(()=>o(i,f(n))),c(e,r)},$$slots:{default:!0}})},l=e=>{var t=Re(),r=C(t,!0);p(t),b(()=>o(r,f(n))),c(e,t)};r(a,e=>{t.roleTooltip?e(s):e(l,-1)}),c(e,i)};r(l,e=>{t.region&&a()&&e(u)}),p(n),b(()=>o(s,t.region?t.region.label??t.region.id:t.title)),S(1,n,()=>D,()=>J(`swap`)),c(e,n)});var h=v(m,2),y=e=>{var n=Ve(),r=C(n);x(r,()=>t.action),p(n),c(e,n)};r(h,e=>{t.action&&e(y)}),p(d);var w=v(d,2),E=C(w);x(E,()=>t.children),p(w),p(i),b(e=>l(w,1,e),[()=>n(T(`px-4 pb-4 pt-5`,u()))]),c(e,i)},O=e=>{var n=w(),r=_(n);x(r,()=>t.children),c(e,n)};r(y,e=>{t.region||t.title?e(E):e(O,-1)}),c(e,m),d()}var Ue=t(`<!> <!>`,1);function We(e,t){i(t,!0);{let n=g(()=>P(`workers.provider-modal`));Y(e,{get title(){return f(n)},children:(e,n)=>{var i=Ue(),s=_(i),l=e=>{{let n=g(()=>P(`common.error-occurred`));te(e,{intent:`error`,get title(){return f(n)},class:`mb-4`,children:(e,n)=>{a();var r=u();b(()=>o(r,t.serverError)),c(e,r)},$$slots:{default:!0}})}};r(s,e=>{t.serverError&&e(l)});var d=v(s,2);x(d,()=>t.fields),c(e,i)},$$slots:{default:!0}})}d()}var X=[`lambda`,`agentcore`,`cloud-run`,`modal`],Z={lambda:{value:`lambda`,providerType:`aws-lambda`,icon:A,labelKey:`workers.provider-lambda`,descriptionKey:`workers.provider-lambda-description`,badgeLabel:`Lambda`,releaseStage:`public-preview`,templates:{terraform:le,cloudFormation:{template:de,fileName:`temporal-worker-role.yaml`}},terraformModuleHref:`${V}/aws/lambda`,fields:{resource:je,access:G},scaling:`invoke`,details:e=>{let{lambdaArn:t,iamRoleArn:n,roleExternalId:r}=re(e);return[{labelKey:`workers.preview-resource-lambda`,value:t,truncate:!0},{labelKey:`workers.preview-access-aws`,value:n,truncate:!0},{labelKey:`deployments.role-external-id`,value:r,truncate:!0}]}},agentcore:{value:`agentcore`,providerType:`aws-agentcore`,icon:A,labelKey:`workers.provider-agentcore`,descriptionKey:`workers.provider-agentcore-description`,badgeLabel:`AgentCore`,releaseStage:`pre-release`,templates:{terraform:se,cloudFormation:{template:ue,fileName:`temporal-agentcore-role.yaml`}},terraformModuleHref:`${V}/aws/agentcore`,fields:{resource:pe,access:G},scaling:`invoke`,details:e=>{let{agentCoreEndpointArn:t,iamRoleArn:n,roleExternalId:r}=ie(e);return[{labelKey:`workers.preview-resource-agentcore`,value:t,truncate:!0},{labelKey:`workers.preview-access-aws`,value:n,truncate:!0},{labelKey:`deployments.role-external-id`,value:r,truncate:!0}]}},"cloud-run":{value:`cloud-run`,providerType:`gcp-cloud-run`,icon:N,labelKey:`workers.provider-cloud-run`,descriptionKey:`workers.provider-cloud-run-description`,badgeLabel:`Cloud Run`,releaseStage:`public-preview`,templates:{terraform:ce},fields:{resource:Ae,access:Oe},scaling:`replicas`,details:e=>{let{gcpWorkerPool:t,gcpProject:n,gcpRegion:r,gcpServiceAccount:i}=ne(e);return[{labelKey:`workers.gcp-worker-pool-label`,value:t,truncate:!0},{labelKey:`workers.gcp-project-label`,value:n},{labelKey:`workers.gcp-region-label`,value:r},{labelKey:`workers.gcp-service-account-label`,value:i,truncate:!0}]}},modal:{value:`modal`,providerType:`modal-function`,icon:M,labelKey:`workers.provider-modal`,descriptionKey:`workers.provider-modal-description`,badgeLabel:`Modal`,releaseStage:`pre-release`,fields:{resource:Ne},section:We,scaling:`invoke`,details:e=>{let{modalAppName:t,modalFunctionName:n,modalEnvironment:r,modalWorkspaceId:i,modalAppVersion:a}=ae(e);return[{labelKey:`workers.modal-app-name-label`,value:t},{labelKey:`workers.modal-function-name-label`,value:n},{labelKey:`workers.modal-environment-label`,value:r},{labelKey:`workers.modal-workspace-id-label`,value:i},{labelKey:`workers.modal-version-label`,value:a}]}}},Ge=e=>{var t;return!!e&&!!((t=Z[e])!=null&&t.section)},Ke={lambda:Z.lambda.templates,agentcore:Z.agentcore.templates,"cloud-run":Z[`cloud-run`].templates,modal:void 0},qe=new Map(X.flatMap(e=>[[Z[e].providerType,e],[e,e]])),Q=e=>e===void 0?void 0:qe.get(e),Je=e=>{throw Error(`No case for compute provider: ${String(e)}`)},$=e=>Object.entries((e==null?void 0:e.scalingGroups)??{}).map(([e,t])=>{var n;return{name:e,regionIds:((t==null?void 0:t.regionIds)??[]).filter(Boolean),providerType:(t==null?void 0:t.providerType)??(t==null||(n=t.provider)==null?void 0:n.type),group:t}}),Ye=e=>$(e).some(({regionIds:e})=>e.length>0),Xe=(e,t)=>{let n=$(e),r=n.filter(({regionIds:e})=>e.length===0);return t.map(({regionId:e,role:t=`replica`,label:i})=>{let a=i??e,o=n.filter(({regionIds:t})=>t.includes(e));return o.length?{regionId:e,label:a,role:t,match:`region`,groups:o}:r.length?{regionId:e,label:a,role:t,match:`catch-all`,groups:r}:{regionId:e,label:a,role:t,match:`none`,groups:[]}})},Ze=e=>{let t=Q(e);return t?P(Z[t].labelKey):e},Qe=e=>{let t=Q(e);return t?Z[t].badgeLabel:e},$e=e=>{let t=[[36e5,`h`],[6e4,`m`],[1e3,`s`]].find(([t])=>e>=t&&e%t===0);return t?`${e/t[0]}${t[1]}`:`${e}ms`},et=[],tt=e=>(e==null?void 0:e.regions)??et,nt=e=>Object.fromEntries(((e==null?void 0:e.providers)??[]).filter(({credentials:e})=>!!e).map(({value:e,credentials:t})=>[e,t])),rt=(e,t)=>{var n;let r=e==null||(n=e.providers)==null||(n=n.find(({value:e})=>e===t))==null?void 0:n.deployRegions;return r?[...r]:void 0};export{J as _,Qe as a,V as b,Ye as c,X as d,Q as f,Y as g,Je as h,Ze as i,Xe as l,Ge as m,nt as n,$e as o,Ke as p,rt as r,$ as s,tt as t,Z as u,Ie as v,K as y};