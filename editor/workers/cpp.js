import{runClang as Oe}from"../vendor/clang/bundle.js";var b=class _{static read_bytes(t,r){let c=new _;return c.buf=t.getUint32(r,!0),c.buf_len=t.getUint32(r+4,!0),c}static read_bytes_array(t,r,c){let R=[];for(let e=0;e<c;e++)R.push(_.read_bytes(t,r+8*e));return R}},C=class _{static read_bytes(t,r){let c=new _;return c.buf=t.getUint32(r,!0),c.buf_len=t.getUint32(r+4,!0),c}static read_bytes_array(t,r,c){let R=[];for(let e=0;e<c;e++)R.push(_.read_bytes(t,r+8*e));return R}},V=0,W=1,G=2;var B=4;var z=1;var D=class{write_bytes(t,r){t.setUint8(r,this.fs_filetype),t.setUint16(r+2,this.fs_flags,!0),t.setBigUint64(r+8,this.fs_rights_base,!0),t.setBigUint64(r+16,this.fs_rights_inherited,!0)}constructor(t,r){this.fs_rights_base=0n,this.fs_rights_inherited=0n,this.fs_filetype=t,this.fs_flags=r}};var M=8,L=class{write_bytes(t,r){t.setBigUint64(r,this.dev,!0),t.setBigUint64(r+8,this.ino,!0),t.setUint8(r+16,this.filetype),t.setBigUint64(r+24,this.nlink,!0),t.setBigUint64(r+32,this.size,!0),t.setBigUint64(r+38,this.atim,!0),t.setBigUint64(r+46,this.mtim,!0),t.setBigUint64(r+52,this.ctim,!0)}constructor(t,r,c){this.dev=0n,this.nlink=0n,this.atim=0n,this.mtim=0n,this.ctim=0n,this.ino=t,this.filetype=r,this.size=c}},te=0;var ne=1,F=class _{static read_bytes(t,r){return new _(t.getBigUint64(r,!0),t.getUint8(r+8),t.getUint32(r+16,!0),t.getBigUint64(r+24,!0),t.getUint16(r+36,!0))}constructor(t,r,c,R,e){this.userdata=t,this.eventtype=r,this.clockid=c,this.timeout=R,this.flags=e}},P=class{write_bytes(t,r){t.setBigUint64(r,this.userdata,!0),t.setUint16(r+8,this.error,!0),t.setUint8(r+10,this.eventtype)}constructor(t,r,c){this.userdata=t,this.error=r,this.eventtype=c}};var Re=class{enable(t){this.log=pe(t===void 0?!0:t,this.prefix)}get enabled(){return this.isEnabled}constructor(t){this.isEnabled=t,this.prefix="wasi:",this.enable(t)}};function pe(_,t){return _?console.log.bind(console,"%c%s","color: #265BA0",t):()=>{}}var S=new Re(!1);var g=class extends Error{constructor(t){super("exit with exit code "+t),this.code=t}},j=class{start(t){this.inst=t;try{return t.exports._start(),0}catch(r){if(r instanceof g)return r.code;throw r}}initialize(t){this.inst=t,t.exports._initialize&&t.exports._initialize()}constructor(t,r,c,R={}){this.args=[],this.env=[],this.fds=[],S.enable(R.debug),this.args=t,this.env=r,this.fds=c;let e=this;this.wasiImport={args_sizes_get(n,s){let i=new DataView(e.inst.exports.memory.buffer);i.setUint32(n,e.args.length,!0);let o=0;for(let a of e.args)o+=a.length+1;return i.setUint32(s,o,!0),S.log(i.getUint32(n,!0),i.getUint32(s,!0)),0},args_get(n,s){let i=new DataView(e.inst.exports.memory.buffer),o=new Uint8Array(e.inst.exports.memory.buffer),a=s;for(let l=0;l<e.args.length;l++){i.setUint32(n,s,!0),n+=4;let d=new TextEncoder().encode(e.args[l]);o.set(d,s),i.setUint8(s+d.length,0),s+=d.length+1}return S.enabled&&S.log(new TextDecoder("utf-8").decode(o.slice(a,s))),0},environ_sizes_get(n,s){let i=new DataView(e.inst.exports.memory.buffer);i.setUint32(n,e.env.length,!0);let o=0;for(let a of e.env)o+=new TextEncoder().encode(a).length+1;return i.setUint32(s,o,!0),S.log(i.getUint32(n,!0),i.getUint32(s,!0)),0},environ_get(n,s){let i=new DataView(e.inst.exports.memory.buffer),o=new Uint8Array(e.inst.exports.memory.buffer),a=s;for(let l=0;l<e.env.length;l++){i.setUint32(n,s,!0),n+=4;let d=new TextEncoder().encode(e.env[l]);o.set(d,s),i.setUint8(s+d.length,0),s+=d.length+1}return S.enabled&&S.log(new TextDecoder("utf-8").decode(o.slice(a,s))),0},clock_res_get(n,s){let i;switch(n){case 1:{i=5000n;break}case 0:{i=1000000n;break}default:return 52}return new DataView(e.inst.exports.memory.buffer).setBigUint64(s,i,!0),0},clock_time_get(n,s,i){let o=new DataView(e.inst.exports.memory.buffer);if(n===0)o.setBigUint64(i,BigInt(new Date().getTime())*1000000n,!0);else if(n==1){let a;try{a=BigInt(Math.round(performance.now()*1e6))}catch{a=0n}o.setBigUint64(i,a,!0)}else o.setBigUint64(i,0n,!0);return 0},fd_advise(n,s,i,o){return e.fds[n]!=null?0:8},fd_allocate(n,s,i){return e.fds[n]!=null?e.fds[n].fd_allocate(s,i):8},fd_close(n){if(e.fds[n]!=null){let s=e.fds[n].fd_close();return e.fds[n]=void 0,s}else return 8},fd_datasync(n){return e.fds[n]!=null?e.fds[n].fd_sync():8},fd_fdstat_get(n,s){if(e.fds[n]!=null){let{ret:i,fdstat:o}=e.fds[n].fd_fdstat_get();return o?.write_bytes(new DataView(e.inst.exports.memory.buffer),s),i}else return 8},fd_fdstat_set_flags(n,s){return e.fds[n]!=null?e.fds[n].fd_fdstat_set_flags(s):8},fd_fdstat_set_rights(n,s,i){return e.fds[n]!=null?e.fds[n].fd_fdstat_set_rights(s,i):8},fd_filestat_get(n,s){if(e.fds[n]!=null){let{ret:i,filestat:o}=e.fds[n].fd_filestat_get();return o?.write_bytes(new DataView(e.inst.exports.memory.buffer),s),i}else return 8},fd_filestat_set_size(n,s){return e.fds[n]!=null?e.fds[n].fd_filestat_set_size(s):8},fd_filestat_set_times(n,s,i,o){return e.fds[n]!=null?e.fds[n].fd_filestat_set_times(s,i,o):8},fd_pread(n,s,i,o,a){let l=new DataView(e.inst.exports.memory.buffer),d=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let f=b.read_bytes_array(l,s,i),p=0;for(let u of f){let{ret:w,data:N}=e.fds[n].fd_pread(u.buf_len,o);if(w!=0)return l.setUint32(a,p,!0),w;if(d.set(N,u.buf),p+=N.length,o+=BigInt(N.length),N.length!=u.buf_len)break}return l.setUint32(a,p,!0),0}else return 8},fd_prestat_get(n,s){let i=new DataView(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let{ret:o,prestat:a}=e.fds[n].fd_prestat_get();return a?.write_bytes(i,s),o}else return 8},fd_prestat_dir_name(n,s,i){if(e.fds[n]!=null){let{ret:o,prestat:a}=e.fds[n].fd_prestat_get();if(a==null)return o;let l=a.inner.pr_name;return new Uint8Array(e.inst.exports.memory.buffer).set(l.slice(0,i),s),l.byteLength>i?37:0}else return 8},fd_pwrite(n,s,i,o,a){let l=new DataView(e.inst.exports.memory.buffer),d=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let f=C.read_bytes_array(l,s,i),p=0;for(let u of f){let w=d.slice(u.buf,u.buf+u.buf_len),{ret:N,nwritten:I}=e.fds[n].fd_pwrite(w,o);if(N!=0)return l.setUint32(a,p,!0),N;if(p+=I,o+=BigInt(I),I!=w.byteLength)break}return l.setUint32(a,p,!0),0}else return 8},fd_read(n,s,i,o){let a=new DataView(e.inst.exports.memory.buffer),l=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let d=b.read_bytes_array(a,s,i),f=0;for(let p of d){let{ret:u,data:w}=e.fds[n].fd_read(p.buf_len);if(u!=0)return a.setUint32(o,f,!0),u;if(l.set(w,p.buf),f+=w.length,w.length!=p.buf_len)break}return a.setUint32(o,f,!0),0}else return 8},fd_readdir(n,s,i,o,a){let l=new DataView(e.inst.exports.memory.buffer),d=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let f=0;for(;;){let{ret:p,dirent:u}=e.fds[n].fd_readdir_single(o);if(p!=0)return l.setUint32(a,f,!0),p;if(u==null)break;if(i-f<u.head_length()){f=i;break}let w=new ArrayBuffer(u.head_length());if(u.write_head_bytes(new DataView(w),0),d.set(new Uint8Array(w).slice(0,Math.min(w.byteLength,i-f)),s),s+=u.head_length(),f+=u.head_length(),i-f<u.name_length()){f=i;break}u.write_name_bytes(d,s,i-f),s+=u.name_length(),f+=u.name_length(),o=u.d_next}return l.setUint32(a,f,!0),0}else return 8},fd_renumber(n,s){if(e.fds[n]!=null&&e.fds[s]!=null){let i=e.fds[s].fd_close();return i!=0?i:(e.fds[s]=e.fds[n],e.fds[n]=void 0,0)}else return 8},fd_seek(n,s,i,o){let a=new DataView(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let{ret:l,offset:d}=e.fds[n].fd_seek(s,i);return a.setBigInt64(o,d,!0),l}else return 8},fd_sync(n){return e.fds[n]!=null?e.fds[n].fd_sync():8},fd_tell(n,s){let i=new DataView(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let{ret:o,offset:a}=e.fds[n].fd_tell();return i.setBigUint64(s,a,!0),o}else return 8},fd_write(n,s,i,o){let a=new DataView(e.inst.exports.memory.buffer),l=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let d=C.read_bytes_array(a,s,i),f=0;for(let p of d){let u=l.slice(p.buf,p.buf+p.buf_len),{ret:w,nwritten:N}=e.fds[n].fd_write(u);if(w!=0)return a.setUint32(o,f,!0),w;if(f+=N,N!=u.byteLength)break}return a.setUint32(o,f,!0),0}else return 8},path_create_directory(n,s,i){let o=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let a=new TextDecoder("utf-8").decode(o.slice(s,s+i));return e.fds[n].path_create_directory(a)}else return 8},path_filestat_get(n,s,i,o,a){let l=new DataView(e.inst.exports.memory.buffer),d=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let f=new TextDecoder("utf-8").decode(d.slice(i,i+o)),{ret:p,filestat:u}=e.fds[n].path_filestat_get(s,f);return u?.write_bytes(l,a),p}else return 8},path_filestat_set_times(n,s,i,o,a,l,d){let f=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let p=new TextDecoder("utf-8").decode(f.slice(i,i+o));return e.fds[n].path_filestat_set_times(s,p,a,l,d)}else return 8},path_link(n,s,i,o,a,l,d){let f=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null&&e.fds[a]!=null){let p=new TextDecoder("utf-8").decode(f.slice(i,i+o)),u=new TextDecoder("utf-8").decode(f.slice(l,l+d)),{ret:w,inode_obj:N}=e.fds[n].path_lookup(p,s);return N==null?w:e.fds[a].path_link(u,N,!1)}else return 8},path_open(n,s,i,o,a,l,d,f,p){let u=new DataView(e.inst.exports.memory.buffer),w=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let N=new TextDecoder("utf-8").decode(w.slice(i,i+o));S.log(N);let{ret:I,fd_obj:ue}=e.fds[n].path_open(s,N,a,l,d,f);if(I!=0)return I;e.fds.push(ue);let de=e.fds.length-1;return u.setUint32(p,de,!0),0}else return 8},path_readlink(n,s,i,o,a,l){let d=new DataView(e.inst.exports.memory.buffer),f=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let p=new TextDecoder("utf-8").decode(f.slice(s,s+i));S.log(p);let{ret:u,data:w}=e.fds[n].path_readlink(p);if(w!=null){let N=new TextEncoder().encode(w);if(N.length>a)return d.setUint32(l,0,!0),8;f.set(N,o),d.setUint32(l,N.length,!0)}return u}else return 8},path_remove_directory(n,s,i){let o=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let a=new TextDecoder("utf-8").decode(o.slice(s,s+i));return e.fds[n].path_remove_directory(a)}else return 8},path_rename(n,s,i,o,a,l){let d=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null&&e.fds[o]!=null){let f=new TextDecoder("utf-8").decode(d.slice(s,s+i)),p=new TextDecoder("utf-8").decode(d.slice(a,a+l)),{ret:u,inode_obj:w}=e.fds[n].path_unlink(f);if(w==null)return u;if(u=e.fds[o].path_link(p,w,!0),u!=0&&e.fds[n].path_link(f,w,!0)!=0)throw"path_link should always return success when relinking an inode back to the original place";return u}else return 8},path_symlink(n,s,i,o,a){let l=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[i]!=null){let d=new TextDecoder("utf-8").decode(l.slice(n,n+s)),f=new TextDecoder("utf-8").decode(l.slice(o,o+a));return 58}else return 8},path_unlink_file(n,s,i){let o=new Uint8Array(e.inst.exports.memory.buffer);if(e.fds[n]!=null){let a=new TextDecoder("utf-8").decode(o.slice(s,s+i));return e.fds[n].path_unlink_file(a)}else return 8},poll_oneoff(n,s,i){if(i===0)return 28;if(i>1)return S.log("poll_oneoff: only a single subscription is supported"),58;let o=new DataView(e.inst.exports.memory.buffer),a=F.read_bytes(o,n),l=a.eventtype,d=a.clockid,f=a.timeout;if(l!==te)return S.log("poll_oneoff: only clock subscriptions are supported"),58;let p;if(d===1)p=()=>BigInt(Math.round(performance.now()*1e6));else if(d===0)p=()=>BigInt(new Date().getTime())*1000000n;else return 28;let u=a.flags&ne?f:p()+f;for(;u>p(););return new P(a.userdata,0,l).write_bytes(o,s),0},proc_exit(n){throw new g(n)},proc_raise(n){throw"raised signal "+n},sched_yield(){},random_get(n,s){let i=new Uint8Array(e.inst.exports.memory.buffer).subarray(n,n+s);if("crypto"in globalThis&&(typeof SharedArrayBuffer>"u"||!(e.inst.exports.memory.buffer instanceof SharedArrayBuffer)))for(let o=0;o<s;o+=65536)crypto.getRandomValues(i.subarray(o,o+65536));else for(let o=0;o<s;o++)i[o]=Math.random()*256|0},sock_recv(n,s,i){throw"sockets not supported"},sock_send(n,s,i){throw"sockets not supported"},sock_shutdown(n,s){throw"sockets not supported"},sock_accept(n,s){throw"sockets not supported"}}}};var y=class{fd_allocate(t,r){return 58}fd_close(){return 0}fd_fdstat_get(){return{ret:58,fdstat:null}}fd_fdstat_set_flags(t){return 58}fd_fdstat_set_rights(t,r){return 58}fd_filestat_get(){return{ret:58,filestat:null}}fd_filestat_set_size(t){return 58}fd_filestat_set_times(t,r,c){return 58}fd_pread(t,r){return{ret:58,data:new Uint8Array}}fd_prestat_get(){return{ret:58,prestat:null}}fd_pwrite(t,r){return{ret:58,nwritten:0}}fd_read(t){return{ret:58,data:new Uint8Array}}fd_readdir_single(t){return{ret:58,dirent:null}}fd_seek(t,r){return{ret:58,offset:0n}}fd_sync(){return 0}fd_tell(){return{ret:58,offset:0n}}fd_write(t){return{ret:58,nwritten:0}}path_create_directory(t){return 58}path_filestat_get(t,r){return{ret:58,filestat:null}}path_filestat_set_times(t,r,c,R,e){return 58}path_link(t,r,c){return 58}path_unlink(t){return{ret:58,inode_obj:null}}path_lookup(t,r){return{ret:58,inode_obj:null}}path_open(t,r,c,R,e,n){return{ret:54,fd_obj:null}}path_readlink(t){return{ret:58,data:null}}path_remove_directory(t){return 58}path_rename(t,r,c){return 58}path_unlink_file(t){return 58}},x=class _{static issue_ino(){return _.next_ino++}static root_ino(){return 0n}constructor(){this.ino=_.issue_ino()}};x.next_ino=1n;var T=class extends y{fd_allocate(t,r){if(!(this.file.size>t+r)){let c=new Uint8Array(Number(t+r));c.set(this.file.data,0),this.file.data=c}return 0}fd_fdstat_get(){return{ret:0,fdstat:new D(B,0)}}fd_filestat_set_size(t){if(this.file.size>t)this.file.data=new Uint8Array(this.file.data.buffer.slice(0,Number(t)));else{let r=new Uint8Array(Number(t));r.set(this.file.data,0),this.file.data=r}return 0}fd_read(t){let r=this.file.data.slice(Number(this.file_pos),Number(this.file_pos+BigInt(t)));return this.file_pos+=BigInt(r.length),{ret:0,data:r}}fd_pread(t,r){return{ret:0,data:this.file.data.slice(Number(r),Number(r+BigInt(t)))}}fd_seek(t,r){let c;switch(r){case V:c=t;break;case W:c=this.file_pos+t;break;case G:c=BigInt(this.file.data.byteLength)+t;break;default:return{ret:28,offset:0n}}return c<0?{ret:28,offset:0n}:(this.file_pos=c,{ret:0,offset:this.file_pos})}fd_tell(){return{ret:0,offset:this.file_pos}}fd_write(t){if(this.file.readonly)return{ret:8,nwritten:0};if(this.file_pos+BigInt(t.byteLength)>this.file.size){let r=this.file.data;this.file.data=new Uint8Array(Number(this.file_pos+BigInt(t.byteLength))),this.file.data.set(r)}return this.file.data.set(t,Number(this.file_pos)),this.file_pos+=BigInt(t.byteLength),{ret:0,nwritten:t.byteLength}}fd_pwrite(t,r){if(this.file.readonly)return{ret:8,nwritten:0};if(r+BigInt(t.byteLength)>this.file.size){let c=this.file.data;this.file.data=new Uint8Array(Number(r+BigInt(t.byteLength))),this.file.data.set(c)}return this.file.data.set(t,Number(r)),{ret:0,nwritten:t.byteLength}}fd_filestat_get(){return{ret:0,filestat:this.file.stat()}}constructor(t){super(),this.file_pos=0n,this.file=t}};var m=class extends x{path_open(t,r,c){if(this.readonly&&(r&BigInt(64))==BigInt(64))return{ret:63,fd_obj:null};if((t&M)==M){if(this.readonly)return{ret:63,fd_obj:null};this.data=new Uint8Array([])}let R=new T(this);return c&z&&R.fd_seek(0n,G),{ret:0,fd_obj:R}}get size(){return BigInt(this.data.byteLength)}stat(){return new L(this.ino,B,this.size)}constructor(t,r){super(),this.data=new Uint8Array(t),this.readonly=!!r?.readonly}};var Q=`// CF+ local-run version of GCC's <bits/stdc++.h>, for Clang + libc++ (wasm32-wasip1).
// It includes every header GCC 13's bits/stdc++.h includes that libc++ provides, under the same
// C++-version guards. Not available here (and reported to the user when used):
//   <csetjmp>     needs WebAssembly exception handling, not enabled in this toolchain
//   <stacktrace>, <spanstream>, <stdfloat>   not implemented by libc++
// Exceptions (try/throw) are also unavailable: the bundled libc++ is built without them.
#ifndef CodeforcesPLUS_BITS_STDCXX_H
#define CodeforcesPLUS_BITS_STDCXX_H

// C
#include <cassert>
#include <cctype>
#include <cerrno>
#include <cfloat>
#include <ciso646>
#include <climits>
#include <clocale>
#include <cmath>
#include <csignal>
#include <cstdarg>
#include <cstddef>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <cwchar>
#include <cwctype>

#if __cplusplus >= 201103L
#include <ccomplex>
#include <cfenv>
#include <cinttypes>
#include <cstdalign>
#include <cstdbool>
#include <cstdint>
#include <ctgmath>
#include <cuchar>
#endif

// C++
#include <algorithm>
#include <bitset>
#include <complex>
#include <deque>
#include <exception>
#include <fstream>
#include <functional>
#include <iomanip>
#include <ios>
#include <iosfwd>
#include <iostream>
#include <istream>
#include <iterator>
#include <limits>
#include <list>
#include <locale>
#include <map>
#include <memory>
#include <new>
#include <numeric>
#include <ostream>
#include <queue>
#include <set>
#include <sstream>
#include <stack>
#include <stdexcept>
#include <streambuf>
#include <string>
#include <typeinfo>
#include <utility>
#include <valarray>
#include <vector>

#if __cplusplus >= 201103L
#include <array>
#include <atomic>
#include <chrono>
#include <codecvt>
#include <condition_variable>
#include <forward_list>
#include <future>
#include <initializer_list>
#include <mutex>
#include <random>
#include <ratio>
#include <regex>
#include <scoped_allocator>
#include <system_error>
#include <thread>
#include <tuple>
#include <typeindex>
#include <type_traits>
#include <unordered_map>
#include <unordered_set>
#endif

#if __cplusplus >= 201402L
#include <shared_mutex>
#endif

#if __cplusplus >= 201703L
#include <any>
#include <charconv>
#include <filesystem>
#include <optional>
#include <memory_resource>
#include <string_view>
#include <variant>
#endif

#if __cplusplus >= 202002L
#include <barrier>
#include <bit>
#include <compare>
#include <concepts>
#include <coroutine>
#include <latch>
#include <numbers>
#include <ranges>
#include <span>
#include <stop_token>
#include <semaphore>
#include <source_location>
#include <syncstream>
#include <version>
#endif

#if __cplusplus > 202002L
#include <expected>
#include <print>
#include <stdatomic.h>
#endif

#endif
`;var Z=`// Force-included (-include) in every local C++ build. Provides GCC/libstdc++ helpers that common
// competitive-programming code uses but libc++ lacks. Local Run only; Codeforces itself uses real GCC.
#ifndef CodeforcesPLUS_GCC_COMPAT_H
#define CodeforcesPLUS_GCC_COMPAT_H
#ifdef __cplusplus
#include <type_traits>
namespace std {
// libstdc++: std::__gcd (from <algorithm>)
template <class T>
constexpr T __gcd(T a, T b) {  // single return statement: valid C++11 constexpr
  return b == 0 ? a : __gcd(b, T(a % b));
}
// libstdc++: std::__lg = floor(log2(n)) for n > 0
constexpr int __lg(int n) { return 31 - __builtin_clz((unsigned)n); }
constexpr long __lg(long n) { return (long)(sizeof(long) * 8 - 1) - __builtin_clzl((unsigned long)n); }
constexpr long long __lg(long long n) { return 63 - __builtin_clzll((unsigned long long)n); }
constexpr unsigned __lg(unsigned n) { return 31 - __builtin_clz(n); }
constexpr unsigned long long __lg(unsigned long long n) { return 63 - __builtin_clzll(n); }
}  // namespace std
#endif
#endif
`;var q=_=>_.length>1048576?`${_.slice(0,1048576)}
\u2026 output truncated at 1 MB`:_;function se(){return new Promise((_,t)=>{let r=indexedDB.open("cfplus-run",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv"),r.onsuccess=()=>_(r.result),r.onerror=()=>t(r.error)})}async function ie(_){let t=await se();return new Promise((r,c)=>{let R=t.transaction("kv").objectStore("kv").get(_);R.onsuccess=()=>r(R.result??null),R.onerror=()=>c(R.error)})}async function oe(_,t){let r=await se();return new Promise((c,R)=>{let e=r.transaction("kv","readwrite");e.objectStore("kv").put(t,_),e.oncomplete=()=>c(),e.onerror=()=>R(e.error)})}var Se=new TextEncoder,ee=new TextDecoder,ce={bits:{"stdc++.h":Q},"csesplus_gcc_compat.h":Z},le=`#include "csesplus_gcc_compat.h"
#include <bits/stdc++.h>
`,fe=["-O2","-Wall","-fno-exceptions","-Ishim","-D_WASI_EMULATED_SIGNAL"],ae=["-lwasi-emulated-signal","-Wl,-z,stack-size=67108864"],_e=_=>`pch|clang-22.0.0-git20695-13|${_}|${Q.length}|${Z.length}`,Y=_=>self.postMessage({type:"status",text:_}),H=null;async function k(_,t){let r="";try{return{out:await Oe(_,t,{stdout(){},stderr:R=>R&&(r+=ee.decode(R))}),diag:r}}catch(c){return{out:null,diag:r||String(c?.message??c)}}}var J=new Map;async function Te(_){if(J.has(_))return J.get(_);let t=await ie(_e(_)).catch(()=>null);return t||(Y(`Preparing bits/stdc++.h for ${_.toUpperCase()} (first time only, about 20\u201330 s)\u2026`),t=(await k(["clang++",`-std=${_}`,...fe,"-x","c++-header","pre.h","-o","pre.h.pch"],{"pre.h":le,shim:ce})).out?.["pre.h.pch"]??null,t&&await oe(_e(_),t).catch(()=>{})),J.set(_,t),t}var ge=_=>_.replace(/\/tmp\/[\w.-]+\.o: /g,"").trim();async function xe({code:_,lang:t,std:r}){if(t==="c")return Y("Compiling with Clang (C99)\u2026"),k(["clang","-std=c99","-O2","-Wall","-D_WASI_EMULATED_SIGNAL","main.c",...ae,"-o","a.wasm"],{"main.c":_});let c={"main.cpp":_,shim:ce},R=["clang++",`-std=${r}`,...fe];if(/#\s*include\s*<bits\/stdc\+\+\.h>/.test(_)){let e=await Te(r);e?(c["pre.h"]=le,c["pre.h.pch"]=e,R.push("-include-pch","pre.h.pch")):R.push("-include","shim/csesplus_gcc_compat.h")}else R.push("-include","shim/csesplus_gcc_compat.h");return Y(`Compiling with Clang (${r.toUpperCase()})\u2026`),k([...R,"main.cpp",...ae,"-o","a.wasm"],c)}async function me(_){let t=new m([]),r=new m([]),c=new j([],[],[new T(new m(Se.encode(_))),new T(t),new T(r)]),R=await WebAssembly.instantiate(H,{wasi_snapshot_preview1:c.wasiImport}),e=performance.now(),n=0,s=null;try{typeof WebAssembly.promising=="function"?(c.inst=R,await WebAssembly.promising(R.exports._start)()):n=c.start(R)}catch(i){if(i instanceof g)n=i.code;else{let o=String(i?.message??i);n=134,s=/call stack/i.test(o)?"Recursion too deep for the browser (stack overflow). Browsers allow roughly 10,000 levels of C/C++ recursion; Codeforces allows far more. Your code may still be correct on Codeforces.":/unreachable/i.test(o)?"Program aborted (for example abort(), a failed assert, or an invalid operation).":/out of bounds/i.test(o)?"Invalid memory access (out of bounds).":o}}return{exit:n,error:s,runMs:Math.round(performance.now()-e),stdout:q(ee.decode(t.data)),stderr:q(ee.decode(r.data))}}try{Y("Loading the C/C++ compiler\u2026"),await k(["clang++","-fsyntax-only","w.cpp"],{"w.cpp":"int main(){}"}),self.postMessage({type:"ready"})}catch(_){self.postMessage({type:"init-error",message:String(_?.message??_)})}self.onmessage=async({data:_})=>{if(_.op==="compile"){let t=performance.now(),r=await xe(_),c=Math.round(performance.now()-t),R=r.out?.["a.wasm"];H=R?await WebAssembly.compile(R):null,self.postMessage({id:_.id,ok:!!H,compileMs:c,diagnostics:ge(r.diag)})}else if(_.op==="run"){if(!H)return self.postMessage({id:_.id,ok:!1,exit:-1,error:"Not compiled."});let t=await me(_.stdin??"");self.postMessage({id:_.id,ok:t.exit===0&&!t.error,...t})}};
