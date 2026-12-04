import mongoose from 'mongoose';
const {Schema}=mongoose,base={timestamps:true,minimize:false};
const draft=new Schema({id:{type:String,required:true},guildId:{type:String,required:true},actorId:{type:String,required:true},kind:{type:String,enum:['wizard','embed'],required:true},version:{type:Number,required:true},payload:{type:Schema.Types.Mixed,required:true},history:[{version:Number,actorId:String,at:Date,payload:Schema.Types.Mixed}],expiresAt:{type:Date,required:true}},base);
draft.index({guildId:1,actorId:1,kind:1,id:1},{unique:true});draft.index({guildId:1,updatedAt:-1});draft.index({expiresAt:1},{expireAfterSeconds:0});
const receipt=new Schema({scope:{type:String,unique:true},hash:String,status:String,response:Schema.Types.Mixed,httpStatus:Number,expiresAt:Date},base);receipt.index({expiresAt:1},{expireAfterSeconds:0});
const user=new Schema({userId:{type:String,unique:true},theme:{type:String,enum:['light','dark'],default:'dark'},language:{type:String,default:'pt-BR'},timezone:{type:String,default:'America/Sao_Paulo'},notifications:{type:Boolean,default:false},consents:[{purpose:String,version:String,accepted:Boolean,at:Date}]},base);
const backup=new Schema({id:{type:String,unique:true},guildId:{type:String,index:true},actorId:String,manifest:Schema.Types.Mixed,expiresAt:Date},base);backup.index({expiresAt:1},{expireAfterSeconds:0});
export const Draft=mongoose.model('WizardDraft',draft),RequestReceipt=mongoose.model('IdempotencyKey',receipt),UserPreference=mongoose.model('UserPreference',user),BackupManifest=mongoose.model('BackupManifest',backup);
export const models=[Draft,RequestReceipt,UserPreference,BackupManifest];
const punishment=new Schema({id:{type:String,unique:true},guildId:{type:String,required:true},targetId:String,actorId:String,action:String,reason:String,durationMinutes:Number,operationId:String,itemIndex:Number,revokedAt:Date,revokedBy:String,revokeReason:String,expiresAt:Date},base);
punishment.index({guildId:1,targetId:1,createdAt:-1});punishment.index({guildId:1,operationId:1,itemIndex:1},{unique:true});punishment.index({expiresAt:1},{expireAfterSeconds:0});
const lock=new Schema({guildId:String,channelId:String,actorId:String,operationId:String,beforeSendMessages:{type:Boolean,default:null},state:{type:String,enum:['pending','active','restoring','restored','unknown']},expiresAt:Date},base);lock.index({guildId:1,channelId:1},{unique:true});lock.index({expiresAt:1},{expireAfterSeconds:0});
export const Punishment=mongoose.model('Punishment',punishment),ChannelLock=mongoose.model('ChannelLock',lock);
models.push(Punishment,ChannelLock);
const nativeControl=new Schema({guildId:{type:String,unique:true},busy:{type:Boolean,default:false},version:{type:Number,default:0},operationId:String,state:String},base);
const nativeRevision=new Schema({guildId:String,ruleId:String,creatorId:String,actorId:String,operationId:String,itemIndex:Number,version:Number,state:String,reason:String,before:Schema.Types.Mixed,requested:Schema.Types.Mixed,after:Schema.Types.Mixed,expiresAt:Date},base);
nativeRevision.index({guildId:1,operationId:1,itemIndex:1},{unique:true});nativeRevision.index({guildId:1,ruleId:1,version:-1});nativeRevision.index({expiresAt:1},{expireAfterSeconds:0});
export const NativeControl=mongoose.model('NativeControl',nativeControl),NativeRevision=mongoose.model('NativeRevision',nativeRevision);
models.push(NativeControl,NativeRevision);
const structureControl=new Schema({guildId:{type:String,unique:true},busy:{type:Boolean,default:false},operationId:String,itemKey:String,state:String},base);
export const StructureControl=mongoose.model('StructureControl',structureControl);
models.push(StructureControl);
const policy=new Schema({guildId:{type:String,unique:true},authorId:String,version:{type:Number,default:0},payload:Schema.Types.Mixed},base);
const decision=new Schema({guildId:String,eventId:String,ruleId:String,targetId:String,channelId:String,policyVersion:Number,action:String,roleId:String,grantActive:Boolean,state:String,confidenceClass:String,evidenceIds:[String],reason:String,correlationId:String,expiresAt:Date},base);decision.index({guildId:1,eventId:1,ruleId:1},{unique:true});decision.index({guildId:1,targetId:1,ruleId:1,createdAt:-1});decision.index({expiresAt:1},{expireAfterSeconds:0});
const challenge=new Schema({guildId:String,userId:String,policyVersion:Number,nonceHash:String,state:String,messageId:String,expiresAt:Date},base);challenge.index({guildId:1,userId:1},{unique:true});challenge.index({expiresAt:1},{expireAfterSeconds:0});
export const SecurityPolicy=mongoose.model('SecurityPolicy',policy),SecurityDecision=mongoose.model('SecurityDecision',decision),VerificationChallenge=mongoose.model('VerificationChallenge',challenge);
models.push(SecurityPolicy,SecurityDecision,VerificationChallenge);
const asset=new Schema({id:{type:String,unique:true},guildId:String,actorId:String,mime:String,bytes:Number,width:Number,height:Number,hash:String,data:Buffer,expiresAt:Date},base);asset.index({guildId:1,actorId:1,expiresAt:1});asset.index({expiresAt:1},{expireAfterSeconds:0});
const published=new Schema({id:{type:String,unique:true},guildId:String,channelId:String,messageId:String,actorId:String,version:Number,payload:Schema.Types.Mixed,discordHash:String,state:{type:String,default:"ready"},operationId:String,history:[{version:Number,actorId:String,at:Date,payload:Schema.Types.Mixed}],expiresAt:Date},base);published.index({guildId:1,messageId:1},{unique:true});published.index({expiresAt:1},{expireAfterSeconds:0});
export const MediaAsset=mongoose.model('MediaAsset',asset),PublishedMessage=mongoose.model('PublishedMessage',published);models.push(MediaAsset,PublishedMessage);
const schedule=new Schema({id:{type:String,unique:true},guildId:String,actorId:String,version:Number,configVersion:Number,payload:Schema.Types.Mixed,state:String,nextRunAt:Date,dispatchAt:Date,lastOperationId:String,lastResult:String,cancelRequested:Boolean,retentionDays:Number,expiresAt:Date},base);schedule.index({state:1,nextRunAt:1});schedule.index({expiresAt:1},{expireAfterSeconds:0});
export const Schedule=mongoose.model('Schedule',schedule);models.push(Schedule);
const access=new Schema({guildId:{type:String,unique:true},version:Number,grants:[{roleId:String,scopes:[String]}]},base),epoch=new Schema({userId:{type:String,unique:true},epoch:{type:Number,default:0},expiresAt:Date},base);epoch.index({expiresAt:1},{expireAfterSeconds:0});
export const GuildAccess=mongoose.model('GuildAccess',access),SessionEpoch=mongoose.model('SessionEpoch',epoch);models.push(GuildAccess,SessionEpoch);
const moderationPolicy=new Schema({guildId:{type:String,unique:true},authorId:String,version:Number,payload:Schema.Types.Mixed},base),escalation=new Schema({key:{type:String,unique:true},guildId:String,userId:String,operationId:String,state:String,expiresAt:Date},base);escalation.index({expiresAt:1},{expireAfterSeconds:0});
export const ModerationPolicy=mongoose.model('ModerationPolicy',moderationPolicy),Escalation=mongoose.model('Escalation',escalation);models.push(ModerationPolicy,Escalation);
const memberAutomation=new Schema({guildId:{type:String,unique:true},authorId:String,version:Number,payload:Schema.Types.Mixed},base),boostGrant=new Schema({guildId:String,userId:String,roleId:String,policyVersion:Number,state:String,expiresAt:Date},base);boostGrant.index({guildId:1,userId:1,roleId:1},{unique:true});boostGrant.index({expiresAt:1},{expireAfterSeconds:0});
export const MemberAutomation=mongoose.model('MemberAutomation',memberAutomation),BoostGrant=mongoose.model('BoostGrant',boostGrant);models.push(MemberAutomation,BoostGrant);
const logging=new Schema({guildId:{type:String,unique:true},authorId:String,version:Number,payload:Schema.Types.Mixed},base);export const LogPolicy=mongoose.model('LogPolicy',logging);models.push(LogPolicy);

const libraryEntry = new Schema({
  guildId:{type:String,required:true}, id:{type:String,required:true}, slot:{type:Number,required:true},
  name:{type:String,required:true}, category:{type:String,default:''}, version:{type:Number,required:true},
  actorId:{type:String,required:true}, template:{type:Schema.Types.Mixed,required:true},
  history:[{_id:false,version:Number,at:Date,name:String,category:String,template:Schema.Types.Mixed}]
},base);
libraryEntry.index({guildId:1,id:1},{unique:true});
libraryEntry.index({guildId:1,slot:1},{unique:true});
export const LibraryEntry=mongoose.model('KageTemplateLibraryEntry',libraryEntry);
models.push(LibraryEntry);
