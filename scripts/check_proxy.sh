#!/bin/bash

# WSL 代理诊断脚本

echo "=== WSL 代理诊断工具 ==="
echo ""

# 1. 检查 Windows 主机 IP
WINDOWS_IP=$(ip route show | grep default | awk '{print $3}')
echo "1. Windows 主机 IP: $WINDOWS_IP"

# 2. 测试网络连通性
echo ""
echo "2. 测试网络连通性..."
if ping -c 1 -W 1 $WINDOWS_IP > /dev/null 2>&1; then
    echo "   ✅ Windows 主机可达"
else
    echo "   ❌ 无法连接到 Windows 主机"
    exit 1
fi

# 3. 检查环境变量
echo ""
echo "3. 当前代理环境变量:"
echo "   http_proxy=${http_proxy:-未设置}"
echo "   https_proxy=${https_proxy:-未设置}"
echo "   all_proxy=${all_proxy:-未设置}"

# 4. 测试常见代理端口
echo ""
echo "4. 测试代理端口连通性..."
PORTS=(10809 10808 7890 7891 1080 1087 10808 10809)
for port in "${PORTS[@]}"; do
    if timeout 1 bash -c "cat < /dev/null > /dev/tcp/$WINDOWS_IP/$port" 2>/dev/null; then
        echo "   ✅ 端口 $port 开放"
    else
        echo "   ❌ 端口 $port 关闭或拒绝连接"
    fi
done

# 5. 提供建议
echo ""
echo "=== 诊断结果和建议 ==="
echo ""
echo "如果所有端口都关闭，请检查："
echo ""
echo "1. Windows 上的代理服务是否正在运行"
echo "   - 检查 v2ray/clash/其他代理软件是否启动"
echo "   - 查看代理软件的监听端口设置"
echo ""
echo "2. 在 Windows PowerShell 中运行以下命令检查端口："
echo "   netstat -an | findstr \"10809 10808 7890\""
echo ""
echo "3. 检查 Windows 防火墙设置"
echo "   - 确保允许代理端口的入站连接"
echo ""
echo "4. 如果端口不是 10809/10808，请："
echo "   - 查看代理软件的配置"
echo "   - 更新 ~/.bashrc 中的端口号"
echo "   - 运行: source ~/.bashrc"

