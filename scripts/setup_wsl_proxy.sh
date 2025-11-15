#!/bin/bash

# WSL 代理快速设置脚本

echo "=== WSL 代理配置脚本 ==="
echo ""

# 1. 获取 Windows 主机 IP
WINDOWS_IP=$(ip route show | grep default | awk '{print $3}')
if [ -z "$WINDOWS_IP" ]; then
    WINDOWS_IP=$(cat /etc/resolv.conf | grep nameserver | awk '{print $2}')
fi

echo "检测到 Windows 主机 IP: $WINDOWS_IP"
echo ""

# 2. 设置代理端口（可根据实际情况修改）
HTTP_PORT=10809
SOCKS_PORT=10808

# 3. 更新 .bashrc
echo "正在更新 ~/.bashrc..."
# 删除旧的代理配置
sed -i '/export http_proxy=/d' ~/.bashrc
sed -i '/export https_proxy=/d' ~/.bashrc
sed -i '/export all_proxy=/d' ~/.bashrc

# 添加新的代理配置
echo "" >> ~/.bashrc
echo "# WSL Proxy Configuration" >> ~/.bashrc
echo "export http_proxy=\"http://${WINDOWS_IP}:${HTTP_PORT}\"" >> ~/.bashrc
echo "export https_proxy=\"http://${WINDOWS_IP}:${HTTP_PORT}\"" >> ~/.bashrc
echo "export all_proxy=\"socks5://${WINDOWS_IP}:${SOCKS_PORT}\"" >> ~/.bashrc

echo "✅ 已更新 ~/.bashrc"
echo ""

# 4. 加载配置到当前 shell
export http_proxy="http://${WINDOWS_IP}:${HTTP_PORT}"
export https_proxy="http://${WINDOWS_IP}:${HTTP_PORT}"
export all_proxy="socks5://${WINDOWS_IP}:${SOCKS_PORT}"

echo "✅ 已加载代理环境变量到当前 shell"
echo ""
echo "当前代理设置:"
echo "  http_proxy=$http_proxy"
echo "  https_proxy=$https_proxy"
echo "  all_proxy=$all_proxy"
echo ""

# 5. 测试代理连接
echo "正在测试代理连接..."
if curl -I --connect-timeout 5 https://www.google.com > /dev/null 2>&1; then
    echo "✅ 代理连接成功！"
else
    echo "❌ 代理连接失败"
    echo ""
    echo "请检查："
    echo "1. Windows 上的代理服务（v2ray）是否正在运行"
    echo "2. 代理端口是否正确（HTTP: $HTTP_PORT, SOCKS: $SOCKS_PORT）"
    echo "3. Windows 防火墙是否允许连接"
    echo ""
    echo "如果端口不是 $HTTP_PORT/$SOCKS_PORT，请编辑此脚本修改端口号"
fi

echo ""
echo "提示：如果要在新的 shell 中使用代理，请运行："
echo "  source ~/.bashrc"
echo "或者重新打开终端"

